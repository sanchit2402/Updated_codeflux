import React, { useEffect, useRef } from "react";
import ACTIONS from "../Action";

const Editor = ({ socketRef, roomId, onCodeChange }) => {
  const textAreaRef = useRef(null);

  useEffect(() => {
    if (!socketRef.current) return;

    // 👂 Listen for code changes from other users
    socketRef.current.on(ACTIONS.CODE_CHANGE, ({ code }) => {
      if (code !== null && textAreaRef.current.value !== code) {
        textAreaRef.current.value = code;
      }
    });

    // 🔄 Sync code when new user joins
    socketRef.current.on(ACTIONS.SYNC_CODE, ({ code }) => {
      if (code !== null) {
        textAreaRef.current.value = code;
      }
    });

    return () => {
      socketRef.current.off(ACTIONS.CODE_CHANGE);
      socketRef.current.off(ACTIONS.SYNC_CODE);
    };
  }, [socketRef]);

  // ✍️ When user types
  const handleChange = (e) => {
    const value = e.target.value;

    // update parent state
    onCodeChange(value);

    // 📡 emit to other users
    socketRef.current.emit(ACTIONS.CODE_CHANGE, {
      roomId,
      code: value,
    });
  };

  return (
    <textarea
      ref={textAreaRef}
      onChange={handleChange}
      placeholder="Write your code here..."
      style={{
        width: "100%",
        height: "300px",
        background: "#000",
        color: "#0f0",
        padding: "10px",
        fontSize: "16px",
        border: "none",
        outline: "none",
      }}
    />
  );
};

export default Editor;