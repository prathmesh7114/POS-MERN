import React from "react";
import { InboxOutlined } from "@ant-design/icons";

const EmptyState = ({ icon, title, description, action, compact = false }) => {
  return (
    <div className={`app-empty-state${compact ? " app-empty-state-compact" : ""}`}>
      <div className="app-empty-illustration">
        <div className="app-empty-orbit app-empty-orbit-one" />
        <div className="app-empty-orbit app-empty-orbit-two" />
        <div className="app-empty-icon">{icon || <InboxOutlined />}</div>
      </div>
      <h3 className="app-empty-title">{title}</h3>
      <p className="app-empty-description">{description}</p>
      {action ? <div className="app-empty-action">{action}</div> : null}
    </div>
  );
};

export default EmptyState;
