interface WelcomeBannerProps {
  message: string;
  onDismiss: () => void;
}

export function WelcomeBanner({ message, onDismiss }: WelcomeBannerProps) {
  return (
    <div className="banner" role="status">
      <p>{message}</p>
      <button type="button" className="btn btn-ghost" onClick={onDismiss}>
        Dismiss
      </button>
    </div>
  );
}
