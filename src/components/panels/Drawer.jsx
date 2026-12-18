import Control from '../hud/Control';
import { useRef } from 'react';
import { usePanelMotion } from '../../motion/animateDrawer';
import './Drawer.css';
export default function Drawer({ title, close, children }) {
  const ref = useRef();
  const dismiss = usePanelMotion(ref, close);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const r = ref.current.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            dismiss();
        }
      }}
    >
      <Control
        className="close"
        label={'Close ' + title}
        icon="close"
        onClick={dismiss}
      />
      {children}
    </dialog>
  );
}
