import { useChatStore } from "../store/useChatStore";
import { useEffect, useRef, useLayoutEffect } from "react";

import ChatHeader from "./ChatHeader";
import MessageInput from "./MessageInput";
import MessageSkeleton from "./skeletons/MessageSkeleton";
import { useAuthStore } from "../store/useAuthStore";
import { formatMessageTime } from "../lib/utils";
import { CheckCheck, Pencil, Trash2, Smile } from "lucide-react";
import { useState } from "react";
import EmojiPicker from "emoji-picker-react";

const ChatContainer = () => {
  const {
    messages,
    getMessages,
    isMessagesLoading,
    selectedChat,
    subscribeToMessages,
    unsubscribeFromMessages,
    readMessages,
    editMessage,
    deleteMessage,
    reactToMessage,
  } = useChatStore();
  const { authUser, socket } = useAuthStore();
  const messageEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editedMessageText, setEditedMessageText] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [messageToReact, setMessageToReact] = useState(null);

  const handleEmojiClick = async (emojiData) => {
    if (messageToReact) {
      await reactToMessage(messageToReact._id, emojiData.emoji);
      setMessageToReact(null);
      setShowEmojiPicker(false);
    }
  };

  const handleShowEmojiPicker = (message) => {
    setMessageToReact(message);
    setShowEmojiPicker(true);
  };

  const handleEditMessage = (message) => {
    setEditingMessageId(message._id);
    setEditedMessageText(message.text);
  };

  const handleSaveEdit = async () => {
    if (editingMessageId && editedMessageText.trim() !== "") {
      await editMessage(editingMessageId, editedMessageText.trim());
      setEditingMessageId(null);
      setEditedMessageText("");
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (window.confirm("Are you sure you want to delete this message?")) {
      await deleteMessage(messageId);
    }
  };

  useEffect(() => {
    getMessages(selectedChat._id);
    subscribeToMessages();
    return () => {
      unsubscribeFromMessages();
    };
  }, [selectedChat._id, getMessages, subscribeToMessages, unsubscribeFromMessages]);

  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
    // Emit read receipts for messages from the selected chat that are not yet read by the authUser
    if (socket && selectedChat && messages.length > 0) {
      const unreadMessages = messages.filter(
        (message) =>
          message.senderId._id !== authUser._id &&
          !message.readBy.includes(authUser._id) &&
          !readMessages.includes(message._id)
      );

      if (unreadMessages.length > 0) {
        const messageIds = unreadMessages.map((message) => message._id);
        socket.emit("messageRead", {
          senderId: selectedChat.chatType === "private" ? selectedChat.participant._id : selectedChat._id,
          receiverId: authUser._id,
          messageIds,
        });
      }
    }
  }, [messages, selectedChat, authUser._id, socket, readMessages]);

  if (isMessagesLoading) {
    return (
      <div className="flex-1 flex flex-col overflow-auto">
        <ChatHeader />
        <MessageSkeleton />
        <MessageInput />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <ChatHeader />

      <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message._id}
            className={`chat ${message.senderId._id === authUser._id ? "chat-end" : "chat-start"}`}
            ref={messageEndRef}
          >
            <div className=" chat-image avatar">
              <div className="size-10 rounded-full border">
                <img
                  src={
                    message.senderId._id === authUser._id
                      ? authUser.profilePic || "/avatar.png"
                      : message.senderId.profilePic || "/avatar.png"
                  }
                  alt="profile pic"
                />
              </div>
            </div>
            <div className="chat-header mb-1">
              {message.senderId._id !== authUser._id && selectedChat.chatType === "group" && (
                <span className="text-xs opacity-70 ml-1 font-bold">{message.senderId.fullName}</span>
              )}
              <time className="text-xs opacity-50 ml-1">
                {formatMessageTime(message.createdAt)}
              </time>
              {message.senderId._id === authUser._id && (
                <div className="dropdown dropdown-end">
                  <div tabIndex={0} role="button" className="btn btn-ghost btn-sm ">
                    ...
                  </div>
                  <ul
                    tabIndex={0}
                    className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-32"
                  >
                    <li>
                      <button
                        className="flex items-center gap-2"
                        onClick={() => handleEditMessage(message)}
                      >
                        <Pencil size={16} /> Edit
                      </button>
                    </li>
                    <li>
                      <button
                        className="flex items-center gap-2 text-error"
                        onClick={() => handleDeleteMessage(message._id)}
                      >
                        <Trash2 size={16} /> Delete
                      </button>
                    </li>
                    <li>
                      <button
                        className="flex items-center gap-2"
                        onClick={() => handleShowEmojiPicker(message)}
                      >
                        <Smile size={16} /> React
                      </button>
                    </li>
                  </ul>
                </div>
              )}
            </div>
            <div className="chat-bubble flex flex-col">
              {editingMessageId === message._id ? (
                <div className="flex flex-col gap-2">
                  <input
                    type="text"
                    value={editedMessageText}
                    onChange={(e) => setEditedMessageText(e.target.value)}
                    className="input input-bordered w-full input-sm"
                  />
                  <button onClick={handleSaveEdit} className="btn btn-primary btn-sm">
                    Save
                  </button>
                  <button onClick={() => setEditingMessageId(null)} className="btn btn-ghost btn-sm">
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  {message.file && message.fileType === "image" && (
                    <img
                      src={message.file}
                      alt="Attachment"
                      className="sm:max-w-[200px] rounded-md mb-2"
                    />
                  )}
                  {message.file && message.fileType === "video" && (
                    <video
                      src={message.file}
                      controls
                      className="sm:max-w-[200px] rounded-md mb-2"
                    />
                  )}
                  {message.file && message.fileType === "audio" && (
                    <audio
                      src={message.file}
                      controls
                      className="sm:max-w-[200px] rounded-md mb-2"
                    />
                  )}
                  {message.file &&
                    (message.fileType === "application" || message.fileType === "text") && (
                      <a
                        href={message.file}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:underline"
                      >
                        Download File
                      </a>
                    )}
                  {message.text && message.text.includes("🎥 Video Call Ended") ? (
                    <div className="italic font-medium opacity-70 flex items-center gap-2">
                      {message.text}
                    </div>
                  ) : (
                    message.text && <p>{message.text}</p>
                  )}
                </>
              )}
              {message.reactions && message.reactions.length > 0 && (
                <div className="flex gap-1 mt-1">
                  {message.reactions.map((reaction) => (
                    <span key={reaction.userId} className="text-xl">
                      {reaction.emoji}
                    </span>
                  ))}
                </div>
              )}
              {message.senderId === authUser._id &&
                (message.readBy.some(id => id !== authUser._id) || readMessages.includes(message._id)) && (
                  <div className="text-end text-xs flex justify-end items-center gap-1">
                    <span>Read</span> <CheckCheck size={16} className="text-blue-500" />
                  </div>
                )}
            </div>
          </div>
        ))}
      </div>

      <MessageInput />

      {showEmojiPicker && (
        <div className="absolute bottom-20 right-5 z-10">
          <EmojiPicker onEmojiClick={handleEmojiClick} />
        </div>
      )}
    </div>
  );
};
export default ChatContainer;
