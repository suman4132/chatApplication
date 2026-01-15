// frontend/src/components/SearchModal.jsx
import { X, Search as SearchIcon } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";


const SearchModal = ({ onClose }) => {
  const [searchText, setSearchText] = useState("");
  const searchInputRef = useRef(null);
  const { authUser } = useAuthStore();
  const { searchResults, isSearching, searchUsersAndMessages, clearSearchResults, setSelectedChat } = useChatStore();

  useEffect(() => {
    // Focus on search input when modal opens
    searchInputRef.current?.focus();
    return () => clearSearchResults(); // Clear results when modal closes
  }, [clearSearchResults]);

  const handleSearch = (e) => {
    setSearchText(e.target.value);
    if (e.target.value.trim()) {
      searchUsersAndMessages(e.target.value.trim());
    } else {
      clearSearchResults();
    }
  };

  const handleChatSelect = (chat) => {
    setSelectedChat(chat);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center z-50 pt-10">
      <div className="bg-base-100 p-6 rounded-lg shadow-lg w-full max-w-lg">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Search</h2>
          <button onClick={onClose} className="btn btn-sm btn-ghost">
            <X size={20} />
          </button>
        </div>

        <div className="form-control mb-4">
          <div className="input input-bordered flex items-center gap-2">
            <SearchIcon size={20} className="text-zinc-500" />
            <input
              type="text"
              className="grow outline-none bg-transparent"
              placeholder="Search users or messages..."
              value={searchText}
              onChange={handleSearch}
              ref={searchInputRef}
            />
            {isSearching && <span className="loading loading-spinner loading-sm" />}
          </div>
        </div>

        <div className="max-h-96 overflow-y-auto">
          {searchText.trim() === "" ? (
            <p className="text-center text-zinc-500">Start typing to search...</p>
          ) : (
            <>
              {searchResults.users.length > 0 && (
                <div className="mb-4">
                  <h3 className="font-semibold text-lg mb-2">Users</h3>
                  {searchResults.users.map((user) => (
                    <button
                      key={user._id}
                      className="flex items-center gap-3 p-2 w-full hover:bg-base-200 rounded-md"
                      onClick={() => handleChatSelect({ _id: user._id, chatType: "private", participant: user })}
                    >
                      <UserAvatar user={user} />
                      <span>{user.fullName}</span>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.messages.length > 0 && ( // Display messages for existing chats
                <div>
                  <h3 className="font-semibold text-lg mb-2">Messages</h3>
                  {searchResults.messages.map((message) => (
                    <button
                      key={message._id}
                      className="flex items-center gap-3 p-2 w-full hover:bg-base-200 rounded-md text-left"
                      onClick={() =>
                        handleChatSelect({
                          _id: message.chatId._id, // Ensure this is the chat ID
                          chatType: message.chatId.chatType,
                          participant: message.chatId.chatType === "private" ?
                            (message.chatId.participants[0]._id === authUser._id ?
                              message.chatId.participants[1] : message.chatId.participants[0]) : null,
                          group: message.chatId.chatType === "group" ? message.chatId.group : null,
                        })
                      }
                    >
                      <UserAvatar user={message.senderId} />
                      <div>
                        <p className="font-medium">{message.senderId.fullName}</p>
                        <p className="text-sm text-zinc-400">{message.text}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.users.length === 0 && searchResults.messages.length === 0 && ( // No results
                <p className="text-center text-zinc-500">No results found.</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const UserAvatar = ({ user }) => {
  const { onlineUsers } = useChatStore();
  const isOnline = onlineUsers.includes(user._id);

  return (
    <div className="avatar relative">
      <div className="w-10 rounded-full">
        <img src={user.profilePic || "/avatar.png"} alt={user.fullName} />
      </div>
      {isOnline && (
        <span className="badge badge-success badge-xs absolute bottom-0 right-0 transform translate-x-1/2 translate-y-1/2" />
      )}
    </div>
  );
};

export default SearchModal;
