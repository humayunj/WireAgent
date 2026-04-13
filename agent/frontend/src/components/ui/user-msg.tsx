export function UserMsg({ text }: { text: string }) {
  return (
    <div className="flex justify-end mb-4">
      <div className="bg-zinc-800 border border-zinc-700 rounded-2xl rounded-br-sm px-4 py-3 max-w-[72%] text-sm text-white">
        {text}
      </div>
    </div>
  );
}
