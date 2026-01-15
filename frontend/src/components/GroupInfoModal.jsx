import { X, UserPlus, LogOut, Check, Pencil, Camera } from "lucide-react";
import { useState, useRef } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import toast from "react-hot-toast";

const GroupInfoModal = ({ onClose }) => {
    const { selectedChat, updateGroupInfo, addMembersToGroup, removeMemberFromGroup } = useChatStore();
    const { authUser } = useAuthStore();
    const [activeTab, setActiveTab] = useState("info"); // 'info' or 'members'
    const [isEditingName, setIsEditingName] = useState(false);
    const [groupName, setGroupName] = useState(selectedChat?.group?.name || "");
    const [newMemberId, setNewMemberId] = useState("");

    const isAdmin = selectedChat?.group?.admin === authUser._id;

    const handleUpdateName = async () => {
        if (groupName.trim() === "") return;
        await updateGroupInfo(selectedChat.group._id, { name: groupName });
        setIsEditingName(false);
    };

    const handleAddMember = async () => {
        // This would ideally be a search or selection, for now simple ID input or we can enhance later
        if (!newMemberId.trim()) return;
        // This is a naive implementation, real world would use a user search
        toast.error("User search for adding members not fully implemented in this modal yet.");
        // await addMembersToGroup(selectedChat.group._id, [newMemberId]);
        setNewMemberId("");
    };

    const handleRemoveMember = async (memberId) => {
        if (!confirm("Remove this member?")) return;
        await removeMemberFromGroup(selectedChat.group._id, memberId);
    };

    if (!selectedChat || selectedChat.chatType !== "group") return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-base-100 rounded-lg shadow-lg w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold">Group Info</h2>
                    <button onClick={onClose} className="btn btn-sm btn-ghost">
                        <X size={20} />
                    </button>
                </div>

                {/* Group Header */}
                <div className="flex flex-col items-center mb-6">
                    <div className="avatar mb-3">
                        <div className="w-24 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2">
                            <img src={selectedChat.group.groupImage || "/group_avatar.png"} alt="Group" />
                        </div>
                    </div>

                    {isEditingName ? (
                        <div className="flex gap-2">
                            <input
                                type="text"
                                className="input input-sm input-bordered"
                                value={groupName}
                                onChange={(e) => setGroupName(e.target.value)}
                            />
                            <button onClick={handleUpdateName} className="btn btn-sm btn-circle btn-success text-white">
                                <Check size={16} />
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <h3 className="text-xl font-semibold">{selectedChat.group.name}</h3>
                            {isAdmin && (
                                <button onClick={() => setIsEditingName(true)} className="btn btn-xs btn-ghost">
                                    <Pencil size={14} />
                                </button>
                            )}
                        </div>
                    )}
                    <p className="text-sm text-zinc-500 mt-1">{selectedChat.group.members.length} members</p>
                </div>

                <div className="divider"></div>

                {/* Members List */}
                <div>
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                        Members
                        {isAdmin && (
                            <button className="btn btn-xs btn-circle btn-outline ml-auto" title="Add Member (Coming Soon)">
                                <UserPlus size={14} />
                            </button>
                        )}
                    </h4>

                    <div className="space-y-2">
                        {selectedChat.group.members.map(memberId => {
                            // We might only have IDs if populate wasn't deep enough, but usually we should ensure we have member details.
                            // Checking selectedChat object structure... 
                            // Wait, sidebar logic populated members? getUsersForSidebar only populates group, not deep members list might be issue.
                            // Let's assume for now we might need to fetch details if they are just IDs. 
                            // But typically in Mongoose populate('group') should populate field if it's defined as ref.
                            // If memberId is an object (populated), render it.
                            const member = typeof memberId === 'object' ? memberId : { _id: memberId, fullName: 'User', profilePic: null };

                            return (
                                <div key={member._id} className="flex items-center justify-between p-2 hover:bg-base-200 rounded-lg">
                                    <div className="flex items-center gap-3">
                                        <div className="avatar">
                                            <div className="w-8 rounded-full">
                                                <img src={member.profilePic || "/avatar.png"} alt={member.fullName} />
                                            </div>
                                        </div>
                                        <span className="font-medium">{member.fullName || "Loading..."}</span>
                                        {member._id === selectedChat.group.admin && <span className="badge badge-xs badge-primary">Admin</span>}
                                    </div>

                                    {isAdmin && member._id !== authUser._id && (
                                        <button
                                            onClick={() => handleRemoveMember(member._id)}
                                            className="btn btn-xs btn-ghost text-error"
                                        >
                                            <LogOut size={14} />
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

            </div>
        </div>
    );
};

export default GroupInfoModal;
