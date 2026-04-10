export default function LoadingPage() {
  return (
    <div className="min-h-[400px] flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-accent-teal mx-auto"></div>
        <p className="mt-4 text-sm text-dark-400">Loading...</p>
      </div>
    </div>
  );
}
