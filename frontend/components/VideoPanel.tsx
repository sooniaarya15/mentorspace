"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  connState: string;
  peerName?: string;
  mediaError: string | null;
};

export default function VideoPanel({ localStream, remoteStream, connState, peerName, mediaError }: Props) {
  const localRef = useRef<HTMLVideoElement | null>(null);
  const remoteRef = useRef<HTMLVideoElement | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);

  useEffect(() => {
    if (localRef.current) localRef.current.srcObject = localStream;
  }, [localStream]);

  useEffect(() => {
    if (remoteRef.current) remoteRef.current.srcObject = remoteStream;
  }, [remoteStream]);

  function toggle(kind: "audio" | "video") {
    if (!localStream) return;
    const tracks = kind === "audio" ? localStream.getAudioTracks() : localStream.getVideoTracks();
    const next = !(kind === "audio" ? micOn : camOn);
    tracks.forEach((t) => {
      t.enabled = next;
    });
    if (kind === "audio") setMicOn(next);
    else setCamOn(next);
  }

  let statusText = "Waiting for the other person...";
  if (peerName) statusText = `Connecting to ${peerName}...`;
  if (connState === "connected") statusText = "";
  if (connState === "failed") statusText = "Video connection failed. Ask the other person to refresh.";

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800 p-2">
      <div className="relative aspect-video overflow-hidden rounded bg-black">
        <video ref={remoteRef} autoPlay playsInline className="h-full w-full object-cover" />
        {(!remoteStream || statusText) && (
          <div className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-slate-400">
            {statusText || "Waiting for video..."}
          </div>
        )}
        <video
          ref={localRef}
          autoPlay
          playsInline
          muted
          className="absolute bottom-2 right-2 h-20 w-28 rounded border border-slate-600 bg-slate-900 object-cover"
        />
      </div>

      {mediaError && (
        <p className="mt-2 text-xs text-amber-400">
          {mediaError} You can still see and hear the other person.
        </p>
      )}

      <div className="mt-2 flex justify-center gap-2">
        <button
          onClick={() => toggle("audio")}
          disabled={!localStream}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium disabled:opacity-40 ${
            micOn ? "bg-slate-700 hover:bg-slate-600" : "bg-red-600 hover:bg-red-500"
          }`}
        >
          {micOn ? "Mute mic" : "Unmute mic"}
        </button>
        <button
          onClick={() => toggle("video")}
          disabled={!localStream}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium disabled:opacity-40 ${
            camOn ? "bg-slate-700 hover:bg-slate-600" : "bg-red-600 hover:bg-red-500"
          }`}
        >
          {camOn ? "Camera off" : "Camera on"}
        </button>
      </div>
    </div>
  );
}