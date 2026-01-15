import { useRef, useState, useEffect } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import { Image, Send, X } from "lucide-react";
import toast from "react-hot-toast";

const MessageInput = () => {
  const [text, setText] = useState("");
  const [filePreview, setFilePreview] = useState(null); // {dataUrl, type, name}
  const fileInputRef = useRef(null);
  const { sendMessage, selectedChat } = useChatStore();
  const { socket, authUser } = useAuthStore();

  useEffect(() => {
    return () => {
      if (socket && selectedChat) {
        socket.emit("stopTyping", { receiverId: selectedChat._id });
      }
    };
  }, [socket, selectedChat]);

  const handleFocus = () => {
    if (socket && selectedChat) {
      socket.emit("typing", { receiverId: selectedChat._id });
    }
  };

  const handleBlur = () => {
    if (socket && selectedChat) {
      socket.emit("stopTyping", { receiverId: selectedChat._id });
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setFilePreview({
        dataUrl: reader.result,
        type: file.type.split("/")[0], // image, video, audio, application
        name: file.name,
      });
    };
    reader.readAsDataURL(file);
  };

  const removeFile = () => {
    setFilePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim() && !filePreview) return;

    try {
      await sendMessage({
        text: text.trim(),
        file: filePreview?.dataUrl,
        fileType: filePreview?.type,
      });

      // Clear form
      setText("");
      setFilePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  return (
    <div className="p-4 w-full">
      {filePreview && (
        <div className="mb-3 flex items-center gap-2">
          <div className="relative">
            {filePreview.type === "image" && (
              <img
                src={filePreview.dataUrl}
                alt="Preview"
                className="w-20 h-20 object-cover rounded-lg border border-zinc-700"
              />
            )}
            {filePreview.type === "video" && (
              <video
                src={filePreview.dataUrl}
                controls
                className="w-20 h-20 object-cover rounded-lg border border-zinc-700"
              />
            )}
            {filePreview.type === "audio" && (
              <audio
                src={filePreview.dataUrl}
                controls
                className="w-20 h-20 object-cover rounded-lg border border-zinc-700"
              />
            )}
            {(filePreview.type === "application" || filePreview.type === "text") && (
              <div className="w-20 h-20 bg-base-200 rounded-lg border border-zinc-700 flex items-center justify-center">
                <span className="text-xs text-center break-all p-1">{filePreview.name}</span>
              </div>
            )}

            <button
              onClick={removeFile}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-base-300
              flex items-center justify-center"
              type="button"
            >
              <X className="size-3" />
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSendMessage} className="flex items-center gap-2">
        <div className="flex-1 flex gap-2">
          <input
            type="text"
            className="w-full input input-bordered rounded-lg input-sm sm:input-md"
            placeholder="Type a message..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={handleFocus}
            onBlur={handleBlur}
          />
          <input
            type="file"
            accept="*/*"
            className="hidden"
            ref={fileInputRef}
            onChange={handleFileChange}
          />

          <button
            type="button"
            className={`hidden sm:flex btn btn-circle
                     ${filePreview && filePreview.type === 'image' ? "text-emerald-500" : "text-zinc-400"}`}
            onClick={() => fileInputRef.current?.click()}
            title="Attach Image/File"
          >
            <Image size={20} />
          </button>
        </div>
        <button
          type="submit"
          className="btn btn-sm btn-circle"
          disabled={!text.trim() && !filePreview}
        >
          <Send size={22} />
        </button>
      </form>
    </div>
  );
};
export default MessageInput;
