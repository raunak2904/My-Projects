
function MessagesSkeleton() {
  return (
    <div
      className="space-y-2 p-3"
      aria-label="Loading conversations"
      role="status"
    >
      <style>
        {`
          @keyframes messageSkeletonShimmer {
            0% {
              background-position: 200% 0;
            }
            100% {
              background-position: -200% 0;
            }
          }

          .message-skeleton-shimmer {
            background-image: linear-gradient(
              90deg,
              var(--bg-secondary) 25%,
              var(--border) 50%,
              var(--bg-secondary) 75%
            );
            background-size: 200% 100%;
            animation: messageSkeletonShimmer 1.8s ease-in-out infinite;
          }

          @media (prefers-reduced-motion: reduce) {
            .message-skeleton-shimmer {
              animation: none;
            }
          }
        `}
      </style>

      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-3 rounded-xl p-3"
        >
          <div className="message-skeleton-shimmer h-12 w-12 shrink-0 rounded-full" />

          <div className="min-w-0 flex-1 space-y-2">
            <div
              className="message-skeleton-shimmer h-3.5 rounded-full"
              style={{
                width: index % 2 === 0 ? "42%" : "55%",
              }}
            />

            <div
              className="message-skeleton-shimmer h-3 rounded-full"
              style={{
                width: index % 3 === 0 ? "75%" : "62%",
              }}
            />
          </div>

          <div className="message-skeleton-shimmer h-2.5 w-10 shrink-0 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export default MessagesSkeleton;
