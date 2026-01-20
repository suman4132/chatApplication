import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";

export const useChatStore = create((set, get) => ({
  messages: [],
  chats: [], // Renamed from users to chats to hold both private and group chats
  selectedChat: null,
  isChatsLoading: false, // Renamed from isUsersLoading
  isMessagesLoading: false,
  onlineUsers: [],
  typingUsers: [],
  readMessages: [],
  searchResults: { users: [], messages: [] },
  isSearching: false,

  setOnlineUsers: (onlineUsers) => set({ onlineUsers }),
  addTypingUser: (userId) => set((state) => ({ typingUsers: [...state.typingUsers, userId] })),
  removeTypingUser: (userId) =>
    set((state) => ({ typingUsers: state.typingUsers.filter((id) => id !== userId) })),
  addReadMessages: (messageIds) =>
    set((state) => ({
      readMessages: [...state.readMessages, ...messageIds],
    })),

  getChats: async () => {
    set({ isChatsLoading: true });
    try {
      const res = await axiosInstance.get("/messages/users"); // This endpoint now returns chats
      set({ chats: Array.isArray(res.data) ? res.data : [] });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isChatsLoading: false });
    }
  },

  getMessages: async (chatId) => {
    set({ isMessagesLoading: true });
    try {
      const { selectedChat } = get();
      const res = await axiosInstance.get(`/messages/${chatId}?chatType=${selectedChat?.chatType || 'private'}`);
      set({ messages: res.data });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isMessagesLoading: false });
    }
  },

  sendMessage: async (messageData) => {
    const { selectedChat, messages } = get();
    try {
      const res = await axiosInstance.post(
        `/messages/send/${selectedChat._id}?chatType=${selectedChat.chatType}`,
        messageData
      );
      set({ messages: [...messages, res.data] });
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  createGroup: async (groupData) => {
    set({ isChatsLoading: true });
    try {
      const res = await axiosInstance.post("/groups/create", groupData);
      set((state) => ({ chats: [res.data, ...state.chats] }));
      toast.success("Group created successfully");
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isChatsLoading: false });
    }
  },

  addMembersToGroup: async (groupId, newMembers) => {
    try {
      const res = await axiosInstance.post(`/groups/add-members/${groupId}`, { newMembers });
      set((state) => ({
        chats: state.chats.map((chat) =>
          chat._id === groupId ? { ...chat, group: res.data } : chat
        ),
      }));
      toast.success("Members added to group");
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  removeMemberFromGroup: async (groupId, memberId) => {
    try {
      const res = await axiosInstance.delete(`/groups/remove-member/${groupId}/${memberId}`);
      set((state) => ({
        chats: state.chats.map((chat) =>
          chat._id === groupId ? { ...chat, group: res.data } : chat
        ),
      }));
      toast.success("Member removed from group");
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  updateGroupInfo: async (groupId, groupData) => {
    try {
      const res = await axiosInstance.put(`/groups/update/${groupId}`, groupData);
      set((state) => ({
        chats: state.chats.map((chat) =>
          chat._id === groupId ? { ...chat, group: res.data } : chat
        ),
      }));
      toast.success("Group info updated");
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  reactToMessage: async (messageId, emoji) => {
    const { messages } = get();
    try {
      const res = await axiosInstance.post(`/messages/react/${messageId}`, { emoji });
      set({
        messages: messages.map((message) =>
          message._id === messageId ? { ...message, reactions: res.data.reactions } : message
        ),
      });
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  editMessage: async (messageId, newText) => {
    const { messages } = get();
    try {
      const res = await axiosInstance.put(`/messages/edit/${messageId}`, { text: newText });
      set({
        messages: messages.map((message) =>
          message._id === messageId ? { ...message, text: res.data.text } : message
        ),
      });
      toast.success("Message updated");
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  deleteMessage: async (messageId) => {
    const { messages } = get();
    try {
      await axiosInstance.delete(`/messages/delete/${messageId}`);
      set({
        messages: messages.filter((message) => message._id !== messageId),
      });
      toast.success("Message deleted");
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  subscribeToMessages: () => {
    const { selectedChat } = get();
    if (!selectedChat) return;

    const socket = useAuthStore.getState().socket;

    socket.on("newMessage", (newMessage) => {
      // Check if message belongs to current chat
      const isMessageForCurrentChat = 
        (selectedChat.chatId && newMessage.chatId === selectedChat.chatId) || 
        (selectedChat.chatType === "private" && newMessage.senderId._id === selectedChat._id);

      if (isMessageForCurrentChat) {
        set({
          messages: [...get().messages, newMessage],
        });
      }
    });
  },

  unsubscribeFromMessages: () => {
    const socket = useAuthStore.getState().socket;
    socket.off("newMessage");
  },

  subscribeToOnlineUsers: () => {
    const socket = useAuthStore.getState().socket;
    socket.on("getOnlineUsers", (onlineUsers) => {
      set({ onlineUsers });
    });
  },

  unsubscribeFromOnlineUsers: () => {
    const socket = useAuthStore.getState().socket;
    socket.off("getOnlineUsers");
  },

  subscribeToTypingEvents: () => {
    const socket = useAuthStore.getState().socket;
    const { addTypingUser, removeTypingUser, selectedChat } = get();

    socket.on("typing", ({ senderId }) => {
      if (selectedChat && selectedChat.chatType === "private" && selectedChat._id === senderId) {
        addTypingUser(senderId);
      }
    });

    socket.on("stopTyping", ({ senderId }) => {
      if (selectedChat && selectedChat.chatType === "private" && selectedChat._id === senderId) {
        removeTypingUser(senderId);
      }
    });
  },

  unsubscribeFromTypingEvents: () => {
    const socket = useAuthStore.getState().socket;
    socket.off("typing");
    socket.off("stopTyping");
  },

  subscribeToReadReceipts: () => {
    const socket = useAuthStore.getState().socket;
    const { addReadMessages, selectedChat } = get();

    socket.on("messageRead", ({ receiverId, messageIds }) => {
      const { authUser } = useAuthStore.getState();
      if (authUser._id === receiverId && selectedChat && messageIds.length > 0) {
        addReadMessages(messageIds);
      }
    });
  },

  unsubscribeFromReadReceipts: () => {
    const socket = useAuthStore.getState().socket;
    socket.off("messageRead");
  },

  subscribeToMessageUpdates: () => {
    const socket = useAuthStore.getState().socket;
    const { messages, selectedChat } = get();

    socket.on("messageUpdated", (updatedMessage) => {
      const isMessageForCurrentChat = 
        (selectedChat.chatId && updatedMessage.chatId === selectedChat.chatId) || 
        (selectedChat.chatType === "private" && updatedMessage.senderId._id === selectedChat._id);

      if (selectedChat && isMessageForCurrentChat) {
        set({
          messages: messages.map((message) =>
            message._id === updatedMessage._id ? updatedMessage : message
          ),
        });
      }
    });

    socket.on("messageDeleted", ({ messageId, chatId }) => { // Assuming chatId is sent, if not we filter existing messages
       // To be safe, we just filter messages list. If message is not there, nothing happens.
       // But checking chatId optimizes. 
       // Backend deleteMessage emits { messageId } only? Let's check backend.
       // It emits { messageId } inside to(chatParticipants). So we can just trust if it's in our messages list?
       // Yes, if we are part of the chat.
       set({
          messages: messages.filter((message) => message._id !== messageId),
       });
    });

    socket.on("messageReacted", (reactedMessage) => {
      const isMessageForCurrentChat = 
        (selectedChat.chatId && reactedMessage.chatId === selectedChat.chatId) || 
        (selectedChat.chatType === "private" && reactedMessage.senderId._id === selectedChat._id);

      if (selectedChat && isMessageForCurrentChat) {
        set({
          messages: messages.map((message) =>
            message._id === reactedMessage._id ? reactedMessage : message
          ),
        });
      }
    });
  },

  unsubscribeFromMessageUpdates: () => {
    const socket = useAuthStore.getState().socket;
    socket.off("messageUpdated");
    socket.off("messageDeleted");
    socket.off("messageReacted");
  },

  setSelectedChat: (selectedChat) => set({ selectedChat }),

  searchUsersAndMessages: async (query) => {
    set({ isSearching: true });
    try {
      const res = await axiosInstance.get(`/search?query=${query}`);
      set({ searchResults: res.data });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isSearching: false });
    }
  },

  clearSearchResults: () => set({ searchResults: { users: [], messages: [] } }),
}));
