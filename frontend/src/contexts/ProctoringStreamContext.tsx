import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type ScreenShareStatus = 'idle' | 'active' | 'denied' | 'revoked' | 'unsupported';

interface ProctoringStreamValue {
  status: ScreenShareStatus;
  errorMessage: string | null;
  streamRef: React.MutableRefObject<MediaStream | null>;
  requestPermission: () => Promise<boolean>;
  stopCapture: () => void;
  captureFrameBlob: () => Promise<Blob | null>;
}

const ProctoringStreamContext = createContext<ProctoringStreamValue | null>(null);

export function ProctoringStreamProvider({ children }: { children: ReactNode }) {
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState<ScreenShareStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stopCapture = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) {
        track.onended = null;
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStatus((prev) => (prev === 'active' ? 'idle' : prev));
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    setErrorMessage(null);
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== 'function') {
      setStatus('unsupported');
      setErrorMessage('This browser does not support the Screen Capture API.');
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 5 },
        audio: false,
      });

      stopCapture();
      streamRef.current = stream;

      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      await video.play();
      videoRef.current = video;

      const [videoTrack] = stream.getVideoTracks();
      if (videoTrack) {
        videoTrack.onended = () => {
          streamRef.current = null;
          setStatus('revoked');
          setErrorMessage('Screen sharing permission was stopped or revoked.');
        };
      }

      setStatus('active');
      return true;
    } catch {
      setStatus('denied');
      setErrorMessage('Screen sharing permission was denied or cancelled.');
      return false;
    }
  }, [stopCapture]);

  const captureFrameBlob = useCallback(async (): Promise<Blob | null> => {
    const video = videoRef.current;
    if (!streamRef.current || !video || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }

    const canvas = document.createElement('canvas');
    const maxWidth = 1280;
    const scale = video.videoWidth > maxWidth ? maxWidth / video.videoWidth : 1;
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/webp', 0.72);
    });
  }, []);

  useEffect(() => () => stopCapture(), [stopCapture]);

  const value = useMemo(
    () => ({ status, errorMessage, streamRef, requestPermission, stopCapture, captureFrameBlob }),
    [status, errorMessage, requestPermission, stopCapture, captureFrameBlob]
  );

  return (
    <ProctoringStreamContext.Provider value={value}>{children}</ProctoringStreamContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useProctoringStream(): ProctoringStreamValue {
  const ctx = useContext(ProctoringStreamContext);
  if (!ctx) {
    throw new Error('useProctoringStream must be used within ProctoringStreamProvider');
  }
  return ctx;
}
