import React, { useEffect, useState, useRef } from 'react';
import Client from '../components/Client';
import Editor from '../components/Editor';
import { initSocket } from '../socket';
import ACTIONS from '../Action';
import { useLocation, useNavigate, Navigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import Markdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import axios from 'axios';

const EditorPage = () => {
    const socketRef = useRef(null);
    const codeRef = useRef(null);
    const location = useLocation();
    const { roomId } = useParams();
    const reactNavigator = useNavigate();

    const [clients, setClients] = useState([]);
    const [review, setReview] = useState("");
    const [code, setCode] = useState("Hello AI!!!");

    useEffect(() => {
        const init = async () => {
            socketRef.current = await initSocket();

            socketRef.current.on('connection_error', handleErrors);
            socketRef.current.on('connection_failed', handleErrors);

            function handleErrors(e) {
                console.log('socket error', e);
                toast.error('Socket connection failed, try again later');
                reactNavigator('/');
            }

            // JOIN ROOM
            socketRef.current.emit(ACTIONS.JOIN, {
                roomId,
                userName: location.state?.userName,
            });

            // USER JOINED
            socketRef.current.on(ACTIONS.JOINED, ({ allClients, userName, socketId }) => {
                if (userName !== location.state?.userName) {
                    toast.success(`${userName} joined the room.`);
                }

                setClients(allClients);

                if (codeRef.current !== null) {
                    socketRef.current.emit(ACTIONS.SYNC_CODE, {
                        code: codeRef.current,
                        socketId,
                    });
                }
            });

            // USER LEFT
            socketRef.current.on(ACTIONS.DISCONNECTED, ({ socketId, userName }) => {
                toast.error(`${userName} left the room.`);
                setClients((prev) =>
                    prev.filter((client) => client.socketId !== socketId)
                );
            });
        };

        init();

        return () => {
            socketRef.current.disconnect();
            socketRef.current.off(ACTIONS.JOINED);
            socketRef.current.off(ACTIONS.DISCONNECTED);
        };
    }, []);

    if (!location.state) {
        return <Navigate to="/" />;
    }

    // LEAVE ROOM
    const leaveRoom = () => {
        reactNavigator('/');
    };

    // COPY ROOM ID
    const copyRoomId = async () => {
        try {
            await navigator.clipboard.writeText(roomId);
            toast.success("Room ID copied!");
        } catch (err) {
            toast.error("Failed to copy Room ID");
        }
    };

    // 🔵 AI REVIEW
    const reviewCode = async () => {
        setReview("## AI is evaluating your code...");

        try {
            const response = await axios.post(
                'http://localhost:5001/ai/get-review',
                { code }
            );

            setReview(response.data);
        } catch (error) {
            console.error(error);
            toast.error("Failed to fetch code review.");
        }
    };

    return (
        <div className='editorPageWrap' style={{ display: "flex", height: "100vh" }}>

            {/* LEFT PANEL */}
            <div className="aside" style={{ width: "20%", background: "#111", color: "white", padding: "20px" }}>
                <div className="asideInner">
                    <div className="logo">
                        <img src="/Assets/CodeFlux_transparent.png" alt="logo" style={{ width: "100%" }} />
                    </div>

                    <h3>Connected</h3>

                    <div className="clientList">
                        {clients.map((client) => (
                            <Client key={client.socketId} username={client.userName} />
                        ))}
                    </div>
                </div>

                <button onClick={copyRoomId} style={{ marginTop: "10px", width: "100%" }}>
                    Copy Room ID
                </button>

                <button onClick={leaveRoom} style={{ marginTop: "10px", width: "100%" }}>
                    Leave
                </button>
            </div>

            {/* RIGHT PANEL */}
            <div className="editorWrap" style={{ width: "80%", padding: "20px", background: "#1e1e1e", color: "white" }}>

                {/* REAL-TIME EDITOR */}
                <Editor
                    socketRef={socketRef}
                    roomId={roomId}
                    onCodeChange={(newcode) => {
                        codeRef.current = newcode;
                        setCode(newcode);
                    }}
                />

                {/* 🔵 REVIEW BUTTON */}
                <div
                    onClick={reviewCode}
                    style={{
                        background: "#007bff",
                        color: "white",
                        padding: "10px",
                        marginTop: "10px",
                        cursor: "pointer",
                        textAlign: "center",
                        borderRadius: "5px"
                    }}
                >
                    🔵 Review Code
                </div>

                {/* 🧠 AI OUTPUT */}
                <div className="markdown" style={{ marginTop: "20px" }}>
                    <Markdown rehypePlugins={[rehypeHighlight]}>
                        {review}
                    </Markdown>
                </div>

            </div>
        </div>
    );
};

export default EditorPage;