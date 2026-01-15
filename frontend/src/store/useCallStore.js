import { create } from "zustand";
import { useAuthStore } from "./useAuthStore";

export const useCallStore = create((set, get) => ({
  isCalling: false,
  isIncomingCall: false,
  isCallAccepted: false,
  callEnded: false,
  callEnded: false,
  caller: null,
  callerSignal: null,
  stream: null,
  name: "",
  userToCall: null,
  peers: [], // Array of { peerID, peer }
  incomingGroupId: null, // Store Group ID for incoming calls
  callType: "video", // "video" | "audio"
  
  setStream: (stream) => set({ stream }),
  
  addPeer: (peerObj) => set((state) => ({ peers: [...state.peers, peerObj] })),
  removePeer: (peerID) => set((state) => ({ peers: state.peers.filter(p => p.peerID !== peerID) })),
  setPeers: (peers) => set({ peers }),
  
  initiateCall: (userId, type = "video") => set({ 
    isCalling: true, 
    userToCall: userId, 
    callType: type 
  }),
  
  handleIncomingCall: (data) => {
    set({
      isIncomingCall: true,
      caller: data.from,
      callerSignal: data.signal,
      name: data.name,
      incomingGroupId: data.groupId || null,
      callType: data.callType || "video" // Default to video if not specified
    });
  },
  
  acceptCall: () => set({ isCallAccepted: true, isIncomingCall: false }),
  
  endCall: () => {
    set({
        isCalling: false,
        isIncomingCall: false,
        isCallAccepted: false,
        callEnded: true,
        caller: null,
        callerSignal: null,
        stream: null,
        name: ""
    });
    // Stop tracks
    const stream = get().stream;
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
    }
  },
  
  reset: () => set({
    isCalling: false,
    isIncomingCall: false,
    isCallAccepted: false,
    callEnded: false,
    caller: null,
    callerSignal: null,
    stream: null,
    name: ""
  })
}));
