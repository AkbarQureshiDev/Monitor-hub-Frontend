import React from "react";
import ModernChatPanel from "./ChatPanel";

export default function AdminChat({ userId, userName, userAvatar, token }) {
  return (
    <ModernChatPanel
      userId={userId}
      userName={userName}
      userAvatar={userAvatar}
      token={token}
    />
  );
}
