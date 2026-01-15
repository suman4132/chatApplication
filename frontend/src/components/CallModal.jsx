import { useEffect, useRef, useState } from "react";
import Peer from "simple-peer";
import { useCallStore } from "../store/useCallStore";
import { useChatStore } from "../store/useChatStore"; // Import useChatStore
import { useAuthStore } from "../store/useAuthStore";
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff } from "lucide-react";
import toast from "react-hot-toast";

const CallModal = () => {
    const {
        isCalling,
        isIncomingCall,
        isCallAccepted,
        callEnded,
        caller,
        callerSignal,
        stream,
        setStream,
        endCall,
        acceptCall,
        handleIncomingCall,
        initiateCall,
        name,
        userToCall,
        peers,
        addPeer,
        removePeer,
        callType // Add this
    } = useCallStore();

    const { socket, authUser } = useAuthStore();
    const { selectedChat } = useChatStore(); // Get selected chat to check type
    const [me, setMe] = useState("");
    const [callAccepted, setCallAccepted] = useState(false);
    const [isMicOn, setIsMicOn] = useState(true);
    const [isCameraOn, setIsCameraOn] = useState(true);

    const myVideo = useRef();
    const userVideo = useRef();
    const connectionRef = useRef();
    const peersRef = useRef([]); // Store peer connections for group calls

    const isGroupCall = selectedChat?.chatType === "group";

    // ----------------------------------------------------------------
    // GROUP CALL LOGIC
    // ----------------------------------------------------------------
    const { incomingGroupId } = useCallStore();
    const activeGroupId = isGroupCall ? selectedChat?._id : incomingGroupId;
    const shouldRunGroupLogic = (isGroupCall || !!incomingGroupId) && isCalling && socket && stream;

    useEffect(() => {
        // If we have an accepted group call, we rely on activeGroupId
        if (!shouldRunGroupLogic) return;

        // Clean up previous peers if any
        peersRef.current = [];

        // Join the room
        socket.emit("join-room", activeGroupId, authUser._id);

        socket.on("user-connected", (userId) => {
            const peer = createPeer(userId, authUser._id, stream);
            peersRef.current.push({
                peerID: userId,
                peer,
            });
            addPeer({ peerID: userId, peer });
        });

        socket.on("user-joined", (payload) => {
            const peer = addPeerSignal(payload.signal, payload.callerID, stream);
            peersRef.current.push({
                peerID: payload.callerID,
                peer,
            });
            addPeer({ peerID: payload.callerID, peer });
        });

        socket.on("receiving-returned-signal", (payload) => {
            const item = peersRef.current.find((p) => p.peerID === payload.id);
            if (item) {
                item.peer.signal(payload.signal);
            }
        });

        socket.on("user-disconnected", (userId) => {
            const peerObj = peersRef.current.find((p) => p.peerID === userId);
            if (peerObj) {
                peerObj.peer.destroy();
            }
            peersRef.current = peersRef.current.filter((p) => p.peerID !== userId);
            removePeer(userId);
        });

        return () => {
            socket.off("user-connected");
            socket.off("user-joined");
            socket.off("receiving-returned-signal");
            socket.off("user-disconnected");
            if (peersRef.current) {
                peersRef.current.forEach(p => p.peer.destroy());
            }
        };
    }, [isGroupCall, isCalling, socket, stream, selectedChat, authUser, addPeer, removePeer]);

    function createPeer(userToSignal, callerID, stream) {
        const peer = new Peer({
            initiator: true,
            trickle: false,
            stream,
        });

        peer.on("signal", (signal) => {
            socket.emit("sending-signal", { userToSignal, callerID, signal });
        });

        return peer;
    }

    function addPeerSignal(incomingSignal, callerID, stream) {
        const peer = new Peer({
            initiator: false,
            trickle: false,
            stream,
        });

        peer.on("signal", (signal) => {
            socket.emit("returning-signal", { signal, callerID });
        });

        peer.signal(incomingSignal);

        return peer;
    }


    // ----------------------------------------------------------------
    // PRIVATE CALL LOGIC (Original)
    // ----------------------------------------------------------------

    // Listen for incoming calls (Private)
    useEffect(() => {
        if (!socket || isGroupCall) return;

        socket.on("callUser", (data) => {
            handleIncomingCall(data);
        });

        socket.on("callAccepted", (signal) => {
            setCallAccepted(true);
            if (connectionRef.current) {
                connectionRef.current.signal(signal);
            }
        });

        // Group Call Notification
        socket.on("incoming-group-call", (data) => {
            // Check if we are already in a call?
            if (isCalling || isCallAccepted) return;

            // We reuse handleIncomingCall but need to ensure it supports group data
            // Or we handle it explicitly here.
            // Let's reuse handleIncomingCall but we need to know it IS a group call.
            // But handleIncomingCall sets 'caller' which is a single user ID.
            // For group call, we need to set 'userToCall' (groupId) effectively so when we answer we join that room.

            // Wait, to ANSWER a group call, we just set selectedChat to that group (if not set) 
            // and trigger join-room?
            // Actually, we need to populate the Modal.
            // Let's modify handleIncomingCall in store? Or just locally state?
            // Use store for global modal visibility.

            handleIncomingCall({
                from: data.callerId, // Who triggered it
                name: `${data.callerName} in ${data.groupName}`, // Display Name
                signal: null, // No signal yet, we join room on accept
                isGroupCall: true, // Flag
                groupId: data.groupId
            });
        });

        return () => {
            socket.off("callUser");
            socket.off("callAccepted");
            socket.off("incoming-group-call");
        }
    }, [socket, handleIncomingCall, isGroupCall, isCalling, isCallAccepted]);

    // Handle Local Stream (Common)
    useEffect(() => {
        if (isCalling || isIncomingCall) {
            // Check if stream already exists to avoid re-requesting (blinking)
            if (stream) return;

            const constraints = {
                video: callType === "video", // Only enable video if type is video
                audio: true
            };

            navigator.mediaDevices.getUserMedia(constraints)
                .then((currentStream) => {
                    setStream(currentStream);
                    if (myVideo.current && callType === "video") {
                        myVideo.current.srcObject = currentStream;
                    }
                })
                .catch((err) => {
                    console.error("Failed to get local stream", err);
                    if (err.name === "NotReadableError") {
                        toast.error("Camera/Mic is busy. Close other apps/tabs using it.");
                    } else if (err.name === "NotAllowedError") {
                        toast.error("Permission denied. Allow access.");
                    } else {
                        toast.error("Could not access camera/microphone");
                    }
                    endCall();
                });
        } else {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
                setStream(null);
            }
        }
        // Removing 'stream' from deps to prevent loop, but we check 'if (stream)' inside.
        // We really only want this to run when call STATE changes to active.
    }, [isCalling, isIncomingCall, endCall, setStream, callType]);


    // Answer Call
    const answerCall = () => {
        setCallAccepted(true);
        acceptCall();

        // If it's a group call (incoming), we just need to ensure we have the right IDs set
        // The current logic creates a peer immediately for private calls.
        // For group calls, the EFFECT `useEffect(() => { if (!isGroupCall ...` handles joining.
        // BUT we need to make sure `selectedChat` is set correctly for that effect to run!
        // If the user is on a different screen, selectedChat might be null or different.

        // CRITICAL: We need to switch `selectedChat` to the group ID if it's an incoming group call.
        // We can get the groupId from the `callerSignal` (we hacked it to store data there? No).
        // We passed `groupId` in `handleIncomingCall`. We need to store it in `useCallStore`.

        // Let's assume for now the user is IN the chat or we handle context switching.
        // Actually, if we are just joining the room, we don't strictly need `selectedChat` 
        // IF we use `userToCall` (which is groupId) stored in useCallStore.

        // Current `Group Call Logic` Effect relies on `selectedChat`.
        // Let's update that effect to use `useCallStore.groupId` if available? 
        // Or better: When answering, we should probably set `selectedChat` globally?
        // That might be disruptive if they are doing something else.

        // Simple Fix: Private call logic runs below. We should return early if group call.

        // Wait, how do we know if it is a group call here?
        // We need a flag in the store `incomingGroupCallId`.

        // Check `caller` or `signal`.
        // If `signal` is null (from our event above), it's a group call trigger?
        if (!callerSignal) {
            // It is a group call (Mesh network doesn't send 1 OFFER signal, it just bumps you to join).
            // We need to trigger the Group Effect.
            // We can set `userToCall` to the GroupId we received?
            // But we didn't store it yet.

            // TODO: Update useCallStore to store `incomingGroupId`.
            // For now, let's assume we proceed.
            return;
        }

        const peer = new Peer({
            initiator: false,
            trickle: false,
            stream: stream,
        });

        peer.on("signal", (data) => {
            socket.emit("answerCall", { signal: data, to: caller });
        });

        peer.on("stream", (currentStream) => {
            if (userVideo.current && callType === "video") {
                userVideo.current.srcObject = currentStream;
            }
        });

        peer.on("close", () => {
            socket.off("callAccepted");
            endCall();
        });

        peer.signal(callerSignal);
        connectionRef.current = peer;
    };

    // Make Call (Private Initiator)
    useEffect(() => {
        if (!isGroupCall && isCalling && !isCallAccepted && !connectionRef.current) {
            if (!stream) return;

            const peer = new Peer({
                initiator: true,
                trickle: false,
                stream: stream,
            });

            peer.on("signal", (data) => {
                // Get userToCall from store
                if (userToCall) {
                    socket.emit("callUser", {
                        userToCall: userToCall,
                        signalData: data,
                        from: authUser._id,
                        name: authUser.fullName,
                        callType // Send call type
                    });
                }
            });

            peer.on("stream", (currentStream) => {
                if (userVideo.current && callType === "video") {
                    userVideo.current.srcObject = currentStream;
                }
            });

            peer.on("close", () => {
                socket.off("callAccepted");
                endCall();
            });

            socket.on("callAccepted", (signal) => {
                setCallAccepted(true);
                peer.signal(signal);
            });

            // Listen for "callEnded" from the other side
            socket.on("callEnded", () => {
                endCall();
                toast.dismiss();
                toast.error("Call ended");
            });

            connectionRef.current = peer;
        }
    }, [isGroupCall, isCalling, isCallAccepted, stream, authUser, socket, userToCall, endCall, callType]);

    // Cleanup
    useEffect(() => {
        if (!socket) return;
        return () => {
            socket.off("callEnded");
        }
    }, [socket]);

    // Explicit End Call (Common)
    const handleEndCall = () => {
        // Log history (Private only for now, or Group logic placeholder)
        const { sendMessage, selectedChat } = useChatStore.getState();
        if (selectedChat) {
            sendMessage({ text: "🎥 Video Call Ended" });
        }

        if (isGroupCall) {
            // Group leave logic handled by socket disconnect/unmount usually
            // but we can be explicit if we want
            socket.emit("leave-room", selectedChat._id, authUser._id);
        } else {
            if (caller) {
                socket.emit("endCall", { to: caller });
            } else {
                if (userToCall) {
                    socket.emit("endCall", { to: userToCall });
                }
            }
        }

        endCall();
        if (connectionRef.current) connectionRef.current.destroy();
        // Cleanup group peers
        if (peersRef.current) {
            peersRef.current.forEach(p => p.peer.destroy());
            peersRef.current = [];
        }
    };

    // Helper for Group Video
    const VideoComponent = ({ peer }) => { // Renamed to avoid conflict with lucide-react Video
        const ref = useRef();
        useEffect(() => {
            peer.on("stream", (stream) => {
                if (ref.current) ref.current.srcObject = stream;
            });
        }, [peer]);
        return <video playsInline autoPlay ref={ref} className="w-full h-full object-cover" />;
    };

    // ----------------------------------------------------------------
    // TOGGLES
    // ----------------------------------------------------------------
    const toggleMic = () => {
        if (stream) {
            const audioTrack = stream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                setIsMicOn(audioTrack.enabled);
            }
        }
    };

    const toggleCamera = () => {
        if (stream) {
            const videoTrack = stream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.enabled = !videoTrack.enabled;
                setIsCameraOn(videoTrack.enabled);
            }
        }
    };

    // ----------------------------------------------------------------
    // RENDER
    // ----------------------------------------------------------------

    // Helper: Avatar for Audio Mode
    const AudioAvatar = ({ name, isMe }) => (
        <div className="flex flex-col items-center justify-center h-full gap-4 bg-zinc-800">
            <div className="avatar placeholder relative">
                <div className={`w-24 rounded-full ring ring-primary ring-offset-2 ring-offset-zinc-800 ${!isMe && "animate-pulse"}`}>
                    <span className="text-3xl font-bold">{name?.[0]?.toUpperCase()}</span>
                </div>
                {isMe && <div className="absolute bottom-0 right-0 bg-white text-black text-[10px] px-2 py-0.5 rounded-full font-bold">You</div>}
            </div>
            <p className="font-semibold text-lg">{isMe ? "You" : name}</p>
            <div className="flex gap-2">
                <div className="w-2 h-2 bg-primary rounded-full animate-bounce delay-75"></div>
                <div className="w-2 h-2 bg-primary rounded-full animate-bounce delay-150"></div>
                <div className="w-2 h-2 bg-primary rounded-full animate-bounce delay-300"></div>
            </div>
        </div>
    );

    // Group Call UI
    if (isGroupCall && isCalling) {
        return (
            <div className="fixed inset-0 z-50 bg-zinc-900 text-white flex flex-col p-4">
                <div className="flex-1 grid grid-cols-2 md:grid-cols-3 gap-4 auto-rows-fr p-4">
                    {/* My Video / Avatar */}
                    <div className="relative rounded-2xl overflow-hidden border border-zinc-700 shadow-xl" style={{ backgroundColor: "#27272a" }}>
                        {callType === "video" && isCameraOn ? (
                            <>
                                <video muted ref={myVideo} autoPlay className="w-full h-full object-cover transform scale-x-[-1]" />
                                <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-md px-3 py-1 rounded-full text-sm font-medium">You</div>
                            </>
                        ) : (
                            <AudioAvatar name={authUser.fullName} isMe={true} />
                        )}
                    </div>

                    {/* Peers */}
                    {peers.map((peerObj) => (
                        <div key={peerObj.peerID} className="relative rounded-2xl overflow-hidden border border-zinc-700 shadow-xl bg-zinc-800">
                            {callType === "video" ? (
                                <VideoComponent peer={peerObj.peer} />
                            ) : (
                                <AudioAvatar name="Participant" isMe={false} />
                                // Note: We don't have peer names easily in Mesh without extra signaling, using generic for now.
                            )}
                        </div>
                    ))}
                </div>

                {/* Controls */}
                <div className="h-24 flex items-center justify-center gap-6 bg-black/20 backdrop-blur-lg rounded-t-3xl">
                    <button onClick={toggleMic} className={`btn btn-circle btn-lg text-white shadow-lg transition-transform hover:scale-110 ${!isMicOn ? 'btn-error' : 'btn-ghost bg-white/10'}`}>
                        {isMicOn ? <Mic size={28} /> : <MicOff size={28} />}
                    </button>

                    <button onClick={handleEndCall} className="btn btn-error btn-circle btn-xl text-white shadow-lg hover:scale-110 transition-transform">
                        <PhoneOff size={36} />
                    </button>

                    <button onClick={toggleCamera} className={`btn btn-circle btn-lg text-white shadow-lg transition-transform hover:scale-110 ${!isCameraOn ? 'btn-error' : 'btn-ghost bg-white/10'}`}>
                        {isCameraOn ? <Video size={28} /> : <VideoOff size={28} />}
                    </button>
                </div>
            </div>
        );
    }

    // Private Call UI (Existing)
    return (
        <>
            {/* Incoming Call Modal */}
            {isIncomingCall && !isCallAccepted && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
                    <div className="bg-base-100 p-8 rounded-2xl shadow-2xl flex flex-col items-center gap-6 border border-base-200">
                        <div className="avatar animate-pulse">
                            <div className="w-24 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2">
                                <img src="/avatar.png" alt="Caller" />
                            </div>
                        </div>
                        <div className="text-center">
                            <h3 className="text-2xl font-bold mb-1">{name || "Unknown Caller"}</h3>
                            <p className="text-base-content/70">
                                Incoming {callType === "audio" ? "Audio" : "Video"} Call...
                            </p>
                        </div>
                        <div className="flex gap-4">
                            {!stream ? (
                                <div className="flex flex-col items-center gap-2">
                                    <span className="loading loading-spinner text-primary"></span>
                                    <span className="text-xs text-base-content/50">Accessing {callType === "audio" ? "Mic" : "Camera"}...</span>
                                </div>
                            ) : (
                                <>
                                    <button onClick={answerCall} className="btn btn-success btn-circle btn-lg text-white shadow-lg hover:scale-110 transition-transform">
                                        <Phone size={32} />
                                    </button>
                                    <button onClick={handleEndCall} className="btn btn-error btn-circle btn-lg text-white shadow-lg hover:scale-110 transition-transform">
                                        <PhoneOff size={32} />
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Active Private Call Modal */}
            {(isCalling || isCallAccepted) && !isGroupCall && (
                <div className="fixed inset-0 z-50 bg-black flex flex-col">
                    <div className="flex-1 relative w-full h-full overflow-hidden bg-zinc-900">
                        {/* Remote Video / Audio UI (Full Screen) */}
                        {isCallAccepted && !callEnded ? (
                            callType === "video" ? (
                                <video playsInline muted={false} ref={userVideo} autoPlay className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                    <AudioAvatar name={name || "User"} isMe={false} />
                                </div>
                            )
                        ) : (
                            <div className="flex items-center justify-center h-full text-white flex-col gap-4">
                                <div className="avatar mb-4">
                                    <div className="w-32 rounded-full border-4 border-white/10">
                                        <img src="/avatar.png" alt="User" />
                                    </div>
                                </div>
                                <div className="loading loading-ring loading-lg text-primary"></div>
                                <p className="text-2xl font-light tracking-wide">{isCalling ? "Calling..." : "Call Ended"}</p>
                            </div>
                        )}

                        {/* Local Video (Floating) - Only if Video Call */}
                        {callType === "video" && isCameraOn && (
                            <div className="absolute top-5 right-5 w-48 aspect-video bg-black/50 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden shadow-2xl z-20 transition-all hover:scale-105">
                                <video playsInline muted ref={myVideo} autoPlay className="w-full h-full object-cover transform scale-x-[-1]" />
                            </div>
                        )}

                        {/* Controls Bar */}
                        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-6 z-20 bg-black/40 backdrop-blur-xl px-8 py-4 rounded-full border border-white/10 shadow-2xl">
                            <button onClick={toggleMic} className={`btn btn-circle text-white transition-all hover:scale-110 hover:bg-white/20 ${!isMicOn ? 'bg-red-500/80 hover:bg-red-600' : ''}`}>
                                {isMicOn ? <Mic size={24} /> : <MicOff size={24} />}
                            </button>

                            <button onClick={handleEndCall} className="btn btn-error btn-circle btn-lg text-white shadow-lg scale-110 hover:scale-125 transition-transform">
                                <PhoneOff size={32} />
                            </button>

                            <button onClick={toggleCamera} className={`btn btn-circle text-white transition-all hover:scale-110 hover:bg-white/20 ${!isCameraOn ? 'bg-red-500/80 hover:bg-red-600' : ''}`}>
                                {isCameraOn ? <Video size={24} /> : <VideoOff size={24} />}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default CallModal;
