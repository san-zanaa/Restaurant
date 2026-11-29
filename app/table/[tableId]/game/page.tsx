import { Gamepad2 } from "lucide-react";

export default function GamePage() {
  return (
    <div className="flex flex-col items-center justify-center px-4 pt-16 text-center">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-muted">
        <Gamepad2 className="size-8 text-muted-foreground" />
      </div>
      <h1 className="mt-4 text-xl font-bold">Games Coming Soon</h1>
      <p className="mt-2 max-w-xs text-sm text-muted-foreground">
        Restaurant mini-games will be available here soon. Stay tuned!
      </p>
    </div>
  );
}