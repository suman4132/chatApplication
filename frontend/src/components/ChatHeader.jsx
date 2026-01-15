import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
import { useCallStore } from "../store/useCallStore";
import { X, Video, Phone, Users } from "lucide-react"; // Import Users icon for group chats

const ChatHeader = () => {
  const { selectedChat, setSelectedChat, onlineUsers, typingUsers } = useChatStore();
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const isTyping = typingUsers.includes(selectedChat?.chatType === "private" ? selectedChat.participant._id : "");

  const chatName = selectedChat?.chatType === "private" ? selectedChat.participant.fullName : selectedChat?.group?.name;
  const chatImage = selectedChat?.chatType === "private" ? selectedChat.participant.profilePic : selectedChat?.group?.groupImage;
  const chatStatus = selectedChat?.chatType === "private" ? (onlineUsers.includes(selectedChat.participant._id) ? "Online" : "Offline") : `Group (${selectedChat?.group?.members.length} members)`;

  return (
    <div className="p-2.5 border-b border-base-300 relative">
      <div className="flex items-center justify-between">
        <div
          className={`flex items-center gap-3 ${selectedChat?.chatType === "group" ? "cursor-pointer hover:bg-base-200 p-1 rounded-lg transition-colors" : ""}`}
          onClick={() => selectedChat?.chatType === "group" && setShowGroupInfo(true)}
        >
          {/* Avatar */}
          <div className="avatar">
            <div className="size-10 rounded-full relative">
              <img src={chatImage || "/avatar.png"} alt={chatName} />
              {selectedChat?.chatType === "private" && onlineUsers.includes(selectedChat.participant._id) && (
                <span
                  className="absolute bottom-0 right-0 size-3 bg-green-500 
                  rounded-full ring-2 ring-zinc-900"
                />
              )}
            </div>
          </div>

          {/* Chat info */}
          <div>
            <h3 className="font-medium">{chatName}</h3>
            <p className="text-sm text-base-content/70">
              {isTyping && selectedChat?.chatType === "private" ? "Typing..." : chatStatus}
            </p>
          </div>
        </div>

        {/* Close button */}
        <div className="flex items-center gap-2">
          {/* Audio Call Button */}
          <button
            onClick={() => {
              const type = "audio";
              if (selectedChat?.chatType === "private") {
                useCallStore.getState().initiateCall(selectedChat.participant._id, type);
              } else {
                useCallStore.getState().initiateCall(selectedChat._id, type);
                const { socket, authUser } = useAuthStore.getState();
                if (socket) {
                  socket.emit("start-group-call", {
                    groupId: selectedChat._id,
                    callerName: authUser.fullName,
                    callerId: authUser._id,
                    callType: type
                  });
                }
              }
            }}
            className="btn btn-sm btn-circle btn-ghost" title="Audio Call"
          >
            <Phone size={20} />
          </button>

          {/* Video Call Button */}
          <button
            onClick={() => {
              const type = "video";
              if (selectedChat?.chatType === "private") {
                useCallStore.getState().initiateCall(selectedChat.participant._id, type);
              } else {
                // Group Call Logic
                useCallStore.getState().initiateCall(selectedChat._id, type);

                // Notify all members
                const { socket, authUser } = useAuthStore.getState();
                if (socket) {
                  socket.emit("start-group-call", {
                    groupId: selectedChat._id,
                    callerName: authUser.fullName,
                    callerId: authUser._id,
                    callType: type
                  });
                }
              }
            }}
            className="btn btn-sm btn-circle btn-ghost" title="Video Call"
          >
            <Video size={20} />
          </button>
          <button onClick={() => setSelectedChat(null)}>
            <X />
          </button>
        </div>
      </div>

      {showGroupInfo && <GroupInfoModal onClose={() => setShowGroupInfo(false)} />}
    </div>
  );
};
import { useState } from "react";
import GroupInfoModal from "./GroupInfoModal";
export default ChatHeader;
