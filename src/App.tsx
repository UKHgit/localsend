import React, { useState, useEffect, useRef } from 'react';
import { QrCodeDisplay } from './components/QrCodeDisplay';
import { DropZone } from './components/DropZone';
import { StatusBanner } from './components/StatusBanner';
import { WebRTCManager } from './utils/webrtcManager';
import { FileTransferManager } from './utils/fileTransfer';

export default function App() {
  const [connectionState, setConnectionState] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const [localOffer, setLocalOffer] = useState<string>('');
  const [remoteAnswer, setRemoteAnswer] = useState<string>('');
  const [isInitiator, setIsInitiator] = useState<boolean>(true);
  const [statusMessage, setStatusMessage] = useState<string>('Generating connection...');
  const [receivedFiles, setReceivedFiles] = useState<{name: string, size: number}[]>([]);
  const [sentFiles, setSentFiles] = useState<{name: string, size: number}[]>([]);
  
  const webRTCManagerRef = useRef<WebRTCManager | null>(null);
  const fileTransferManagerRef = useRef<FileTransferManager | null>(null);

  // Initialize WebRTC on component mount
  useEffect(() => {
    const initWebRTC = async () => {
      try {
        const webRTCManager = new WebRTCManager();
        webRTCManagerRef.current = webRTCManager;
        
        const fileTransferManager = new FileTransferManager(webRTCManager);
        fileTransferManagerRef.current = fileTransferManager;
        
        // Set up event listeners
        webRTCManager.onConnectionStateChange = (state) => {
          setConnectionState(state);
          if (state === 'connected') {
            setStatusMessage('Connected! Ready to transfer files');
          } else if (state === 'connecting') {
            setStatusMessage('Connecting...');
          } else {
            setStatusMessage('Disconnected. Generate new QR code to reconnect');
          }
        };
        
        fileTransferManager.onFileReceived = (file) => {
          setReceivedFiles(prev => [...prev, { name: file.name, size: file.size }]);
          setStatusMessage(`Received: ${file.name}`);
        };
        
        fileTransferManager.onFileSent = (fileName) => {
          setSentFiles(prev => [...prev, { name: fileName, size: 0 }]);
          setStatusMessage(`Sent: ${fileName}`);
        };
        
        fileTransferManager.onProgress = (progress) => {
          setStatusMessage(`Transfer progress: ${Math.round(progress * 100)}%`);
        };
        
        // Generate offer for QR code
        const offer = await webRTCManager.createOffer();
        setLocalOffer(offer);
        setStatusMessage('Scan QR code to connect');
      } catch (error) {
        setStatusMessage('Error initializing connection');
        console.error('WebRTC init error:', error);
      }
    };
    
    initWebRTC();
    
    return () => {
      webRTCManagerRef.current?.close();
    };
  }, []);

  const handleAnswerInput = (answer: string) => {
    setRemoteAnswer(answer);
    setIsInitiator(false);
    webRTCManagerRef.current?.setRemoteAnswer(answer);
  };

  const handleFileDrop = (files: FileList) => {
    if (connectionState !== 'connected' || !fileTransferManagerRef.current) {
      setStatusMessage('Not connected. Please connect first');
      return;
    }
    
    Array.from(files).forEach(file => {
      fileTransferManagerRef.current?.sendFile(file);
    });
  };

  const handleNewConnection = () => {
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-indigo-800 mb-2">LocalDrop</h1>
          <p className="text-gray-600">Zero-install file sharing on your local network</p>
        </header>

        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-8">
            <div className="flex-1">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Connect with QR Code</h2>
              
              {connectionState === 'disconnected' && localOffer && (
                <QrCodeDisplay 
                  value={localOffer} 
                  onAnswerScanned={handleAnswerInput}
                  isInitiator={isInitiator}
                />
              )}
              
              {connectionState !== 'disconnected' && (
                <div className="flex flex-col items-center justify-center h-64 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
                  <div className="text-center">
                    <div className={`w-4 h-4 rounded-full mb-2 mx-auto ${
                      connectionState === 'connected' ? 'bg-green-500' : 'bg-yellow-500'
                    }`}></div>
                    <p className="text-gray-700 font-medium">
                      {connectionState === 'connected' ? 'Connected!' : 'Connecting...'}
                    </p>
                    <button 
                      onClick={handleNewConnection}
                      className="mt-4 text-indigo-600 hover:text-indigo-800 font-medium"
                    >
                      Generate new connection
                    </button>
                  </div>
                </div>
              )}
            </div>
            
            <div className="flex-1">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                {connectionState === 'connected' ? 'Transfer Files' : 'Waiting for Connection'}
              </h2>
              
              <DropZone 
                onDrop={handleFileDrop} 
                disabled={connectionState !== 'connected'}
              />
              
              {(receivedFiles.length > 0 || sentFiles.length > 0) && (
                <div className="mt-6">
                  <h3 className="font-medium text-gray-700 mb-2">Recent Transfers</h3>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {receivedFiles.map((file, index) => (
                      <div key={index} className="flex items-center p-2 bg-green-50 rounded-lg">
                        <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center mr-3">
                          <span className="text-green-600 text-sm">↓</span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-800">{file.name}</p>
                          <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(1)} KB</p>
                        </div>
                      </div>
                    ))}
                    {sentFiles.map((file, index) => (
                      <div key={index} className="flex items-center p-2 bg-blue-50 rounded-lg">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center mr-3">
                          <span className="text-blue-600 text-sm">↑</span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-800">{file.name}</p>
                          <p className="text-xs text-gray-500">Sent</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        
        <StatusBanner message={statusMessage} />
        
        <div className="text-center text-gray-500 text-sm mt-8">
          <p>LocalDrop works directly between browsers - no servers, no cloud storage</p>
          <p className="mt-1">Files are never stored anywhere except on your devices</p>
        </div>
      </div>
    </div>
  );
}