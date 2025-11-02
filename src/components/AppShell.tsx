import "./AppShell.css";
import { ReactNode } from "react";

type AppShellProps = {
  header: ReactNode;
  main: ReactNode;
  sidebar: ReactNode;
  footer: ReactNode;
};

export const AppShell = ({
  header,
  main,
  sidebar,
  footer
}: AppShellProps): JSX.Element => {
  return (
    <div className="app-shell">
      <header className="app-shell__header">{header}</header>
      <div className="app-shell__content">
        <section className="app-shell__main">{main}</section>
        <aside className="app-shell__sidebar">{sidebar}</aside>
      </div>
      <footer className="app-shell__footer">{footer}</footer>
    </div>
  );
};

