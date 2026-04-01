import { io } from 'socket.io-client';

export const initSocket = async () => {
    const options = {
        forceNew: true, // ✅ fixed
        reconnectionAttempts: Infinity, // ✅ fixed
        timeout: 10000,
        transports: ['websocket'],
    };

    const backendURL = 'http://localhost:5001';

    console.log('Connecting to backend URL:', backendURL);

    return io(backendURL, options);
};