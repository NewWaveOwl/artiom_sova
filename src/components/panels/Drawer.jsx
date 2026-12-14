import { useEffect, useRef } from 'react';
import { animateDrawer } from '../../motion/animateDrawer';
import './Drawer.css';
export default function Drawer({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    const cleanup = animateDrawer(el);
    return () => {
      cleanup?.();
      el.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.clientX < ref.current.getBoundingClientRect().left) close();
      }}
    >
      <button className="close" onClick={close}>
        Close ×
      </button>
      {children}
    </dialog>
  );
}
