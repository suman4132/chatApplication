import { useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
import toast from "react-hot-toast";
import { X } from "lucide-react";

const CreateGroupModal = ({ onClose }) => {
  const { authUser } = useAuthStore();
  const { createGroup, chats } = useChatStore();

  const [groupName, setGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [groupImage, setGroupImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const availableUsers = chats.filter(
    (chat) => chat.chatType === "private" && chat.participant._id !== authUser._id
  ).map((chat) => chat.participant);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
      setGroupImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (groupName.trim() === "" || selectedMembers.length === 0) {
      toast.error("Group name and at least one member are required");
      return;
    }

    await createGroup({
      name: groupName,
      members: selectedMembers,
      groupImage: groupImage,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-base-100 rounded-lg p-6 w-full max-w-md relative">
        <button onClick={onClose} className="absolute top-3 right-3 btn btn-sm btn-circle">
          <X size={18} />
        </button>
        <h2 className="text-2xl font-bold mb-4">Create Group</h2>
        <form onSubmit={handleCreateGroup} className="space-y-4">
          <div>
            <label className="label">Group Name</label>
            <input
              type="text"
              className="input input-bordered w-full"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Group Image</label>
            <input
              type="file"
              accept="image/*"
              className="file-input file-input-bordered w-full"
              onChange={handleImageChange}
            />
            {imagePreview && (
              <div className="mt-2">
                <img src={imagePreview} alt="Group Preview" className="w-20 h-20 object-cover rounded-full" />
              </div>
            )}
          </div>
          <div>
            <label className="label">Select Members</label>
            <div className="h-40 overflow-y-auto border border-base-300 rounded-md p-2">
              {availableUsers.map((user) => (
                <div key={user._id} className="flex items-center gap-2 py-1">
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(user._id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedMembers([...selectedMembers, user._id]);
                      } else {
                        setSelectedMembers(selectedMembers.filter((id) => id !== user._id));
                      }
                    }}
                    className="checkbox checkbox-sm"
                  />
                  <img
                    src={user.profilePic || "/avatar.png"}
                    alt={user.fullName}
                    className="size-8 object-cover rounded-full"
                  />
                  <span>{user.fullName}</span>
                </div>
              ))}
            </div>
          </div>
          <button type="submit" className="btn btn-primary w-full">
            Create Group
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateGroupModal;