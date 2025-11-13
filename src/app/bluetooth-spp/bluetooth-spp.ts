import { Component, OnInit, OnDestroy, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

declare global {
  interface Navigator {
    serial: Serial;
  }
  interface Serial {
    getPorts(): Promise<SerialPort[]>;
    requestPort(options?: SerialPortRequestOptions): Promise<SerialPort>;
    onconnect: ((this: Serial, ev: Event) => any) | null;
    ondisconnect: ((this: Serial, ev: Event) => any) | null;
  }
  interface SerialPort {
    open(options: SerialOptions): Promise<void>;
    close(): Promise<void>;
    readable: ReadableStream<Uint8Array> | null;
    writable: WritableStream<Uint8Array> | null;
    getInfo(): SerialPortInfo;
  }
  interface SerialPortInfo {
    usbVendorId?: number;
    usbProductId?: number;
  }
  interface SerialOptions {
    baudRate: number;
    dataBits?: number;
    stopBits?: number;
    parity?: ParityType;
    bufferSize?: number;
    flowControl?: FlowControlType;
  }
  type ParityType = "none" | "even" | "odd";
  type FlowControlType = "none" | "hardware";
  interface SerialPortRequestOptions {
    filters?: SerialPortFilter[];
  }
  interface SerialPortFilter {
    usbVendorId?: number;
    usbProductId?: number;
  }
}

@Component({
  selector: 'app-bluetooth-spp',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './bluetooth-spp.html',
  styleUrls: ['./bluetooth-spp.css']
})
export class BluetoothSppComponent implements OnInit, OnDestroy {
  port: SerialPort | null = null;
  portInfo: string = '';
  dataToSend: string = '';
  receivedData: string[] = [];
  errorMessage: string = '';
  baudRate: number = 9600; // Default baud rate

  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private textDecoder = new TextDecoder();
  private textEncoder = new TextEncoder();

  constructor(private ngZone: NgZone) {}

  ngOnInit(): void {
    if (!('serial' in navigator)) {
      this.errorMessage = 'Web Serial API not supported in this browser. Please use Chrome 89+ or Edge.';
    }
  }

  async requestPort(): Promise<void> {
    this.errorMessage = '';
    if (!('serial' in navigator)) {
      this.errorMessage = 'Web Serial API not supported in this browser. Please use Chrome 89+ or Edge.';
      return;
    }

    if (!this.baudRate || this.baudRate <= 0) {
      this.errorMessage = 'Please enter a valid baud rate (a positive number).';
      return;
    }

    try {
      console.log('Please select a serial port from the dialog that appears.');
      this.port = await navigator.serial.requestPort();
      await this.connectToPort(this.port);
    } catch (error: any) {
      if (error.name === 'NotFoundError') {
        this.errorMessage = 'No serial port was selected or found. Please ensure your Bluetooth device is paired with your OS and creating a virtual serial port, then try again.';
      } else {
        this.errorMessage = `Error requesting port: ${error.message}`;
      }
      console.error('Error requesting port:', error);
    }
  }

  private async connectToPort(port: SerialPort): Promise<void> {
    try {
      await port.open({ baudRate: this.baudRate });
      this.portInfo = `Vendor ID: ${port.getInfo().usbVendorId || 'N/A'}, Product ID: ${port.getInfo().usbProductId || 'N/A'}`;
      this.reader = port.readable?.getReader() || null;
      this.writer = port.writable?.getWriter() || null;
      this.readLoop();
      console.log('Connected to serial port:', port);
    } catch (error: any) {
      this.errorMessage = `Error connecting to port: ${error.message}`;
      console.error('Error connecting to port:', error);
      this.port = null;
    }
  }

  private async readLoop(): Promise<void> {
    if (!this.reader) {
      return;
    }
    // Use NgZone to ensure Angular change detection runs for updates
    this.ngZone.run(async () => {
      try {
        while (true) {
          const { value, done } = await this.reader!.read();
          if (done) {
            // Allow the serial port to be closed later.
            this.reader!.releaseLock();
            break;
          }
          if (value) {
            const receivedString = this.textDecoder.decode(value);
            this.receivedData.push(receivedString);
            // Limit the number of displayed messages
            if (this.receivedData.length > 50) {
              this.receivedData.shift();
            }
          }
        }
      } catch (error: any) {
        this.errorMessage = `Error reading from port: ${error.message}`;
        console.error('Error reading from port:', error);
      } finally {
        this.reader = null;
        if (this.port) {
          await this.disconnect();
        }
      }
    });
  }

  async sendData(): Promise<void> {
    if (!this.writer || !this.dataToSend) {
      return;
    }
    this.errorMessage = '';
    try {
      const data = this.textEncoder.encode(this.dataToSend + '\n'); // Add newline for command termination
      await this.writer.write(data);
      this.dataToSend = '';
    } catch (error: any) {
      this.errorMessage = `Error sending data: ${error.message}`;
      console.error('Error sending data:', error);
    }
  }

  async disconnect(): Promise<void> {
    this.errorMessage = '';
    try {
      if (this.reader) {
        await this.reader.cancel(); // Signal the readLoop to stop
        this.reader.releaseLock();
        this.reader = null;
      }
      if (this.writer) {
        this.writer.releaseLock();
        this.writer = null;
      }
      if (this.port) {
        await this.port.close();
        this.port = null;
        this.portInfo = '';
        this.receivedData = [];
        console.log('Disconnected from serial port.');
      }
    } catch (error: any) {
      this.errorMessage = `Error disconnecting: ${error.message}`;
      console.error('Error disconnecting:', error);
    }
  }

  ngOnDestroy(): void {
    if (this.port) {
      this.disconnect();
    }
  }
}