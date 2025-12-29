import React, { useState, useRef, useEffect } from 'react';
import { QrCode, Camera, Copy, Check, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import jsQR from 'jsqr';

interface QrCodeDisplayProps {
  value: string;
  onAnswerScanned: (answer: string) => void;
  isInitiator: boolean;
}

export const QrCodeDisplay: React.FC<QrCodeDisplayProps> = ({ 
  value, 
  onAnswerScanned,
  isInitiator
}) => {
  const [copied, setCopied] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scanIntervalRef = useRef<number | null>(null);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const startScanner = async () => {
    setShowScanner(true);
    setScanError(null);
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setScanError('Camera access denied. Please enable camera permissions.');
    }
  };

  const stopScanner = () => {
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
    }
    
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
    }
    
    setShowScanner(false);
  };

  const scanFrame = () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    
    if (!context) return;
    
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert',
      });
      
      if (code) {
        try {
          const parsed = JSON.parse(code.data);
          if (parsed.type === 'answer' && parsed.sdp) {
            onAnswerScanned(code.data);
            stopScanner();
            return;
          }
        } catch (e) {
          // Not a valid answer, continue scanning
        }
      }
    }
    
    scanIntervalRef.current = requestAnimationFrame(scanFrame);
  };

  useEffect(() => {
    if (showScanner && videoRef.current) {
      videoRef.current.onplay = () => {
        if (scanIntervalRef.current) {
          cancelAnimationFrame(scanIntervalRef.current);
        }
        scanIntervalRef.current = requestAnimationFrame(scanFrame);
      };
    }
    
    return () => {
      if (scanIntervalRef.current) {
        cancelAnimationFrame(scanIntervalRef.current);
      }
    };
  }, [showScanner]);

  return (
    <div className="flex flex-col items-center">
      <div className="bg-white p-4 rounded-xl shadow-md mb-4">
        <div className="bg-gray-100 border-2 border-dashed rounded-xl w-48 h-48 flex items-center justify-center mx-auto">
          <QrCode className="text-gray-400 w-16 h-16" />
        </div>
      </div>
      
      <p className="text-gray-600 text-center mb-4">
        {isInitiator 
          ? 'Scan this QR code with another device to receive files' 
          : 'Scan the other device\'s QR code to send files'}
      </p>
      
      <div className="flex gap-2">
        <Button 
          onClick={copyToClipboard}
          variant="outline"
          size="sm"
        >
          {copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
          {copied ? 'Copied!' : 'Copy Code'}
        </Button>
        
        {!isInitiator && (
          <Button 
            onClick={startScanner}
            variant="outline"
            size="sm"
          >
            <Camera className="w-4 h-4 mr-1" />
            Scan QR
          </Button>
        )}
      </div>
      
      {showScanner && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-md">
            <div className="p-4 border-b flex justify-between items-center">
              <h3 className="font-medium">Scan QR Code</h3>
              <Button variant="ghost" size="sm" onClick={stopScanner}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="relative">
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                className="w-full"
              />
              <canvas ref={canvasRef} className="hidden" />
              
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="border-2 border-white rounded-lg w-64 h-64"></div>
              </div>
            </div>
            
            <div className="p-4 text-center">
              <p className="text-gray-600 text-sm">
                Point your camera at the QR code from the other device
              </p>
              {scanError && (
                <p className="text-red-500 text-sm mt-2">{scanError}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};