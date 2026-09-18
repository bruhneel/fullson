import Modal from './Modal.jsx';
import Button from './Button.jsx';

// Delete/confirm dialog. `open` holds the pending item (truthy) or null; `onConfirm` runs the
// action, `loading` disables the button while it's in flight.
export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  loading = false,
  title = 'Delete entry?',
  message = 'This action cannot be undone.',
  confirmLabel = 'Delete',
}) {
  return (
    <Modal
      open={Boolean(open)}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="danger" loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <p className="text-body-md text-muted">{message}</p>
    </Modal>
  );
}
