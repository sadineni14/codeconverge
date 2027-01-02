export default function PageHeader({ icon: Icon, title, subtitle, badge, action, actions }) {
  const tools = action ?? actions;
  return <header className="workspace-page-heading">
    <div className="workspace-heading-copy">
      {badge && <div className="eyebrow">{badge}</div>}
      <div className="workspace-heading-title">{Icon && <span className="heading-icon"><Icon size={23}/></span>}<h1>{title}</h1></div>
      {subtitle && <p>{subtitle}</p>}
    </div>
    {tools && <div className="workspace-heading-actions">{tools}</div>}
  </header>;
}
