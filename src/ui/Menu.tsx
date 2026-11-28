import { useId, useRef, type PropsWithChildren, type ReactNode } from "react";

export function Menu({ title, icon, onOpen, children }: PropsWithChildren<{
  title: string;
  icon?: ReactNode;
  onOpen?: () => void;
}>) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        className={icon ? 'toolbar-button' : 'settings-entry'}
        aria-label={title}
        aria-haspopup="dialog"
        onClick={() => {
          onOpen?.();
          ref.current?.showModal();
        }}
      >
        {icon && <span className="toolbar-icon" aria-hidden="true">{icon}</span>}
        <span className="button-label">{title}</span>
      </button>
      <dialog
        ref={ref}
        className="dialog"
        aria-labelledby={titleId}
        onClick={e => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        onKeyDown={e => {
          if (e.code !== 'Escape') return;
          e.preventDefault();
          e.stopPropagation();
          if (!e.repeat) e.currentTarget.close();
        }}
      >
        <div className="dialog-inner">
          <div className="dialog-heading">
            <h2 id={titleId}>{title}</h2>
            <button className="close-dialog" aria-label="Close" onClick={() => ref.current?.close()}>×</button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
