"use client";

import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";

// Free public STUN servers. Some strict networks also need a TURN server (see Day 13-14).
const ICE_SERVERS: RTCIceServer[] = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
];

type OfferPayload = { sdp: RTCSessionDescriptionInit };
type IcePayload = { candidate: RTCIceCandidateInit };

// Rule: whoever is ALREADY in the room creates the offer when the other person joins ("peer-joined").
// The person who just joined waits for the offer and answers it.
export function useWebRTC(socket: Socket | null, sessionId: string) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [connState, setConnState] = useState("waiting");
  const [mediaError, setMediaError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const mediaPromise = useRef<Promise<MediaStream | null>>(Promise.resolve(null));

  // 1) Ask for camera + microphone once
  useEffect(() => {
    let active = true;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMediaError("Camera and microphone need HTTPS (or localhost).");
      mediaPromise.current = Promise.resolve(null);
      return;
    }

    mediaPromise.current = navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((stream) => {
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return null;
        }
        streamRef.current = stream;
        setLocalStream(stream);
        return stream;
      })
      .catch((err: Error) => {
        if (active) setMediaError(err.message || "Could not use the camera or microphone.");
        return null;
      });

    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  // 2) Signalling + peer connection
  useEffect(() => {
    if (!socket) return;

    let pc: RTCPeerConnection | null = null;
    let pendingIce: RTCIceCandidateInit[] = [];

    const closePc = () => {
      if (pc) {
        pc.onicecandidate = null;
        pc.ontrack = null;
        pc.onconnectionstatechange = null;
        pc.close();
        pc = null;
      }
      pendingIce = [];
      setRemoteStream(null);
      setConnState("waiting");
    };

    const createPc = async () => {
      closePc();
      const stream = await mediaPromise.current;
      const conn = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      pc = conn;

      if (stream) {
        stream.getTracks().forEach((track) => conn.addTrack(track, stream));
      } else {
        // No camera: we can still see and hear the other person
        conn.addTransceiver("audio", { direction: "recvonly" });
        conn.addTransceiver("video", { direction: "recvonly" });
      }

      conn.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("webrtc-ice", { sessionId, candidate: event.candidate.toJSON() });
        }
      };
      conn.ontrack = (event) => {
        setRemoteStream(event.streams[0] ?? new MediaStream([event.track]));
      };
      conn.onconnectionstatechange = () => setConnState(conn.connectionState);
      return conn;
    };

    const flushIce = async (conn: RTCPeerConnection) => {
      const queued = pendingIce;
      pendingIce = [];
      for (const candidate of queued) {
        await conn.addIceCandidate(candidate).catch(() => undefined);
      }
    };

    // The other person joined (or re-joined after a refresh): start a fresh call
    const onPeerJoined = async () => {
      try {
        const conn = await createPc();
        const offer = await conn.createOffer();
        await conn.setLocalDescription(offer);
        socket.emit("webrtc-offer", { sessionId, sdp: conn.localDescription });
      } catch (err) {
        console.error("Creating the offer failed", err);
      }
    };

    const onOffer = async ({ sdp }: OfferPayload) => {
      try {
        const conn = await createPc();
        await conn.setRemoteDescription(sdp);
        await flushIce(conn);
        const answer = await conn.createAnswer();
        await conn.setLocalDescription(answer);
        socket.emit("webrtc-answer", { sessionId, sdp: conn.localDescription });
      } catch (err) {
        console.error("Answering the offer failed", err);
      }
    };

    const onAnswer = async ({ sdp }: OfferPayload) => {
      try {
        if (!pc) return;
        await pc.setRemoteDescription(sdp);
        await flushIce(pc);
      } catch (err) {
        console.error("Applying the answer failed", err);
      }
    };

    const onIce = async ({ candidate }: IcePayload) => {
      if (pc && pc.remoteDescription) {
        await pc.addIceCandidate(candidate).catch(() => undefined);
      } else {
        pendingIce.push(candidate); // arrived too early, apply it after the remote description is set
      }
    };

    socket.on("peer-joined", onPeerJoined);
    socket.on("webrtc-offer", onOffer);
    socket.on("webrtc-answer", onAnswer);
    socket.on("webrtc-ice", onIce);
    socket.on("peer-left", closePc);

    return () => {
      socket.off("peer-joined", onPeerJoined);
      socket.off("webrtc-offer", onOffer);
      socket.off("webrtc-answer", onAnswer);
      socket.off("webrtc-ice", onIce);
      socket.off("peer-left", closePc);
      closePc();
    };
  }, [socket, sessionId]);

  return { localStream, remoteStream, connState, mediaError };
}