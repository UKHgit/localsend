export class WebRTCManager {
  private peerConnection: RTCPeerConnection | null = null;
  private dataChannel: RTCDataChannel | null = null;
  private isInitiator = false;
  
  public onConnectionStateChange: ((state: 'disconnected' | 'connecting' | 'connected') => void) | null = null;
  public onDataChannelOpen: (() => void) | null = null;
  public onDataChannelClose: (() => void) | null = null;
  public onDataReceived: ((data: ArrayBuffer) => void) | null = null;

  constructor() {
    this.initPeerConnection();
  }

  private initPeerConnection() {
    // Create peer connection with minimal configuration
    this.peerConnection = new RTCPeerConnection({
      iceServers: [] // No STUN/TURN servers for local network
    });

    // Set up event listeners
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        // In a real implementation, we would send this to the other peer
        console.log('ICE candidate:', event.candidate);
      }
    };

    this.peerConnection.onconnectionstatechange = () => {
      switch (this.peerConnection?.connectionState) {
        case 'connected':
          this.onConnectionStateChange?.('connected');
          break;
        case 'connecting':
          this.onConnectionStateChange?.('connecting');
          break;
        case 'disconnected':
        case 'failed':
          this.onConnectionStateChange?.('disconnected');
          break;
      }
    };

    this.peerConnection.ondatachannel = (event) => {
      this.setupDataChannel(event.channel);
    };
  }

  private setupDataChannel(channel: RTCDataChannel) {
    this.dataChannel = channel;
    
    channel.onopen = () => {
      this.onDataChannelOpen?.();
    };
    
    channel.onclose = () => {
      this.onDataChannelClose?.();
    };
    
    channel.onmessage = (event) => {
      if (event.data instanceof ArrayBuffer) {
        this.onDataReceived?.(event.data);
      }
    };
  }

  public async createOffer(): Promise<string> {
    this.isInitiator = true;
    
    // Create data channel
    this.dataChannel = this.peerConnection!.createDataChannel('fileTransfer');
    this.setupDataChannel(this.dataChannel);
    
    // Create offer
    const offer = await this.peerConnection!.createOffer();
    await this.peerConnection!.setLocalDescription(offer);
    
    // Return serialized offer for QR code
    return JSON.stringify({
      type: 'offer',
      sdp: offer.sdp
    });
  }

  public async createAnswer(offer: string): Promise<string> {
    this.isInitiator = false;
    
    const parsedOffer = JSON.parse(offer);
    await this.peerConnection!.setRemoteDescription(new RTCSessionDescription(parsedOffer));
    
    const answer = await this.peerConnection!.createAnswer();
    await this.peerConnection!.setLocalDescription(answer);
    
    return JSON.stringify({
      type: 'answer',
      sdp: answer.sdp
    });
  }

  public setRemoteAnswer(answer: string) {
    const parsedAnswer = JSON.parse(answer);
    this.peerConnection!.setRemoteDescription(new RTCSessionDescription(parsedAnswer));
  }

  public sendData(data: ArrayBuffer) {
    if (this.dataChannel?.readyState === 'open') {
      this.dataChannel.send(data);
    } else {
      console.error('Data channel not open');
    }
  }

  public close() {
    this.dataChannel?.close();
    this.peerConnection?.close();
  }
}