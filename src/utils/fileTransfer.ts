import { WebRTCManager } from './webrtcManager';

export class FileTransferManager {
  private webRTCManager: WebRTCManager;
  private fileBuffer: ArrayBuffer[] = [];
  private currentFileMetadata: { name: string; size: number } | null = null;
  private receivedBytes = 0;
  
  public onFileReceived: ((file: File) => void) | null = null;
  public onFileSent: ((fileName: string) => void) | null = null;
  public onProgress: ((progress: number) => void) | null = null;

  constructor(webRTCManager: WebRTCManager) {
    this.webRTCManager = webRTCManager;
    
    // Set up data channel listeners
    this.webRTCManager.onDataReceived = (data) => {
      this.handleIncomingData(data);
    };
  }

  public async sendFile(file: File) {
    // Send file metadata first
    const metadata = {
      type: 'metadata',
      name: file.name,
      size: file.size
    };
    
    this.webRTCManager.sendData(this.stringToArrayBuffer(JSON.stringify(metadata)));
    
    // Send file in chunks
    const chunkSize = 16384; // 16KB chunks
    let offset = 0;
    
    while (offset < file.size) {
      const slice = file.slice(offset, offset + chunkSize);
      const arrayBuffer = await slice.arrayBuffer();
      
      // Send chunk
      this.webRTCManager.sendData(arrayBuffer);
      
      offset += chunkSize;
      this.onProgress?.(offset / file.size);
    }
    
    this.onFileSent?.(file.name);
  }

  private handleIncomingData(data: ArrayBuffer) {
    // Check if this is metadata
    const firstByte = new Uint8Array(data, 0, 1)[0];
    if (firstByte === 123) { // '{' character
      try {
        const metadataString = this.arrayBufferToString(data);
        const metadata = JSON.parse(metadataString);
        
        if (metadata.type === 'metadata') {
          this.currentFileMetadata = {
            name: metadata.name,
            size: metadata.size
          };
          this.fileBuffer = [];
          this.receivedBytes = 0;
          return;
        }
      } catch (e) {
        // Not metadata, treat as file data
      }
    }
    
    // This is file data
    if (this.currentFileMetadata) {
      this.fileBuffer.push(data);
      this.receivedBytes += data.byteLength;
      
      this.onProgress?.(this.receivedBytes / this.currentFileMetadata.size);
      
      // Check if we've received the complete file
      if (this.receivedBytes >= this.currentFileMetadata.size) {
        // Combine all chunks
        const combinedBuffer = this.combineArrayBuffers(this.fileBuffer);
        
        // Create file object
        const file = new File([combinedBuffer], this.currentFileMetadata.name);
        
        // Notify listeners
        this.onFileReceived?.(file);
        
        // Reset for next file
        this.currentFileMetadata = null;
        this.fileBuffer = [];
        this.receivedBytes = 0;
      }
    }
  }

  private stringToArrayBuffer(str: string): ArrayBuffer {
    const encoder = new TextEncoder();
    return encoder.encode(str).buffer;
  }

  private arrayBufferToString(buffer: ArrayBuffer): string {
    const decoder = new TextDecoder();
    return decoder.decode(buffer);
  }

  private combineArrayBuffers(buffers: ArrayBuffer[]): ArrayBuffer {
    const totalLength = buffers.reduce((acc, buf) => acc + buf.byteLength, 0);
    const result = new Uint8Array(totalLength);
    
    let offset = 0;
    for (const buffer of buffers) {
      result.set(new Uint8Array(buffer), offset);
      offset += buffer.byteLength;
    }
    
    return result.buffer;
  }
}