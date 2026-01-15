import { useEffect, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import SidebarSkeleton from "./skeletons/SidebarSkeleton";
import CreateGroupModal from "./CreateGroupModal";
import { Users, PlusCircle, Search } from "lucide-react";

const Sidebar = () => {
  const {
    getChats,
    chats,
    selectedChat,
    setSelectedChat,
    isChatsLoading,
    onlineUsers,
  } = useChatStore();
  const { authUser } = useAuthStore();
  const [showOnlineOnly, setShowOnlineOnly] = useState(false);
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);

  useEffect(() => {
    getChats();
  }, [getChats]);

  const filteredChats = showOnlineOnly
    ? chats.filter((chat) => {
      if (chat.chatType === "private") {
        return onlineUsers.includes(chat.participant._id);
      } else if (chat.chatType === "group") {
        // For groups, show if any member is online (excluding current user)
        return chat.group.members.some(
          (memberId) => onlineUsers.includes(memberId) && memberId !== authUser._id
        );
      }
      return false;
    })
    : chats;

  if (isChatsLoading) return <SidebarSkeleton />;

  return (
    <aside className="h-full w-20 lg:w-72 border-r border-base-300 flex flex-col transition-all duration-200">
      <div className="border-b border-base-300 w-full p-5">
        <div className="flex items-center gap-2">
          <Users className="size-6" />
          <span className="font-medium hidden lg:block">Chats</span>
        </div>

        <div className="mt-3 hidden lg:flex items-center justify-between gap-2">
          <label className="cursor-pointer flex items-center gap-2">
            <input
              type="checkbox"
              checked={showOnlineOnly}
              onChange={(e) => setShowOnlineOnly(e.target.checked)}
              className="checkbox checkbox-sm"
            />
            <span className="text-sm">Show online only</span>
          </label>
          <button onClick={() => setShowCreateGroupModal(true)} className="btn btn-sm btn-outline">
            <PlusCircle size={18} /> New Group
          </button>
        </div>
      </div>

      <div className="overflow-y-auto w-full py-3">
        {filteredChats.map((chat) => (
          <button
            key={chat._id}
            onClick={() => setSelectedChat(chat)}
            className={`
              w-full p-3 flex items-center gap-3
              hover:bg-base-300 transition-colors
              ${selectedChat?._id === chat._id ? "bg-base-300 ring-1 ring-base-300" : ""}
            `}
          >
            <div className="relative mx-auto lg:mx-0">
              <img
                src={
                  chat.chatType === "private"
                    ? chat.participant.profilePic || "/avatar.png"
                    : chat.group.groupImage || "/group_avatar.png"
                }
                alt={chat.chatType === "private" ? chat.participant.fullName : chat.group.name}
                className="size-12 object-cover rounded-full"
              />
              {chat.chatType === "private" && onlineUsers.includes(chat.participant._id) && (
                <span
                  className="absolute bottom-0 right-0 size-3 bg-green-500 
                  rounded-full ring-2 ring-zinc-900"
                />
              )}
            </div>

            {/* Chat info - only visible on larger screens */}
            <div className="hidden lg:block text-left min-w-0">
              <div className="font-medium truncate">
                {chat.chatType === "private" ? chat.participant.fullName : chat.group.name}
              </div>
              <div className="text-sm text-zinc-400">
                {chat.chatType === "private"
                  ? onlineUsers.includes(chat.participant._id) ? "Online" : "Offline"
                  : `Group (${chat.group.members.length} members)`}
              </div>
            </div>
          </button>
        ))}

        {filteredChats.length === 0 && (
          <div className="text-center text-zinc-500 py-4">No chats found</div>
        )}
      </div>

      {showCreateGroupModal && <CreateGroupModal onClose={() => setShowCreateGroupModal(false)} />}
    </aside>
  );
};
export default Sidebar;
