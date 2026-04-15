export function UserMsg({ text }: { text: string }) {
  return (
    <div className="flex justify-end mb-4 animate-slide-up">
      <div className="bg-wire-accent/10 border border-wire-accent/20 rounded-2xl rounded-br-sm px-4 py-2.5 max-w-[72%] text-base text-white">
        {text}
      </div>
    </div>
  );
}
