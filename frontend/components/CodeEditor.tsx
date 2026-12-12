"use client";

import Editor, { type OnMount } from "@monaco-editor/react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import { LANGUAGES } from "@/lib/languages";
import type { SessionState } from "@/lib/types";

type EditorInstance = Parameters<OnMount>[0];

type Props = {
  socket: Socket | null;
  sessionId: string;
  initial: SessionState;
};

type CursorMessage = {
  name: string;
  position: { lineNumber: number; column: number };
};

const SEND_DELAY_MS = 100; // throttle: at most one code update every 100 ms

export default function CodeEditor({ socket, sessionId, initial }: Props) {
  const editorRef = useRef<EditorInstance | null>(null);
  const cursorDecorations = useRef<ReturnType<EditorInstance["createDecorationsCollection"]> | null>(null);
  const pendingCode = useRef<string | null>(null); // remote code that arrived before Monaco finished loading
  const applyingRemote = useRef(false);
  const latestCode = useRef(initial.code);
  const codeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cursorTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [language, setLanguage] = useState(initial.language);

  // Put text that came from the other person into the editor (without sending it back)
  const applyRemoteCode = useCallback((code: string) => {
    const editor = editorRef.current;
    if (!editor) {
      pendingCode.current = code;
      return;
    }
    if (editor.getValue() === code) return;

    applyingRemote.current = true;
    const position = editor.getPosition();
    editor.setValue(code);
    if (position) editor.setPosition(position); // keep my cursor where it was
    applyingRemote.current = false;
    latestCode.current = code;
  }, []);

  // Full state from the server (first join and after every reconnect)
  useEffect(() => {
    applyRemoteCode(initial.code);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLanguage(initial.language);
  }, [initial, applyRemoteCode]);

  // Live updates from the other person
  useEffect(() => {
    if (!socket) return;

    const onCode = (data: { code: string }) => applyRemoteCode(data.code);
    const onLanguage = (data: { language: string }) => setLanguage(data.language);
    const onCursor = (data: CursorMessage) => {
      cursorDecorations.current?.set([
        {
          range: {
            startLineNumber: data.position.lineNumber,
            startColumn: data.position.column,
            endLineNumber: data.position.lineNumber,
            endColumn: data.position.column + 1,
          },
          options: { className: "remote-cursor", hoverMessage: { value: data.name } },
        },
      ]);
    };

    socket.on("code-change", onCode);
    socket.on("language-change", onLanguage);
    socket.on("cursor-change", onCursor);
    return () => {
      socket.off("code-change", onCode);
      socket.off("language-change", onLanguage);
      socket.off("cursor-change", onCursor);
    };
  }, [socket, applyRemoteCode]);

  // Clear timers when leaving the page
  useEffect(() => {
    return () => {
      if (codeTimer.current) clearTimeout(codeTimer.current);
      if (cursorTimer.current) clearTimeout(cursorTimer.current);
    };
  }, []);

  const handleMount: OnMount = (editor) => {
    editorRef.current = editor;
    cursorDecorations.current = editor.createDecorationsCollection();

    if (pendingCode.current !== null) {
      applyRemoteCode(pendingCode.current);
      pendingCode.current = null;
    }

    editor.onDidChangeCursorPosition(() => {
      if (!socket || cursorTimer.current) return;
      cursorTimer.current = setTimeout(() => {
        cursorTimer.current = null;
        const position = editor.getPosition();
        if (position) {
          socket.emit("cursor-change", {
            sessionId,
            position: { lineNumber: position.lineNumber, column: position.column },
          });
        }
      }, SEND_DELAY_MS);
    });
  };

  // I typed something: send it (throttled)
  const handleChange = (value: string | undefined) => {
    latestCode.current = value ?? "";
    if (applyingRemote.current || !socket || codeTimer.current) return;

    codeTimer.current = setTimeout(() => {
      codeTimer.current = null;
      socket.emit("code-change", { sessionId, code: latestCode.current });
    }, SEND_DELAY_MS);
  };

  const changeLanguage = (value: string) => {
    setLanguage(value);
    socket?.emit("language-change", { sessionId, language: value });
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-slate-700">
      <div className="flex items-center gap-3 border-b border-slate-700 bg-slate-800 px-3 py-2">
        <span className="text-sm text-slate-400">Language</span>
        <select
          value={language}
          onChange={(e) => changeLanguage(e.target.value)}
          className="rounded border border-slate-600 bg-slate-900 px-2 py-1 text-sm"
        >
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <span className="ml-auto text-xs text-slate-500">Shared editor - newest change wins</span>
      </div>
      <div className="min-h-0 flex-1">
        <Editor
          height="100%"
          theme="vs-dark"
          language={language}
          defaultValue={initial.code}
          onMount={handleMount}
          onChange={handleChange}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            automaticLayout: true,
            scrollBeyondLastLine: false,
          }}
        />
      </div>
    </div>
  );
}