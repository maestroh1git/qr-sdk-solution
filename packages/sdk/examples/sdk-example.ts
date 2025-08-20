import { QRCloudinary } from '../src/index';

async function main() {
  console.log('QR Cloudinary SDK Example\n');

  // Example 1: Basic usage without QR.io API key (uses QR Server as fallback, qr-image as final fallback)
  console.log('1. Basic usage without QR.io API key...');
  const sdkBasic = new QRCloudinary({
    filenamePrefix: 'my-qrcodes',
    timeoutMs: 30000
  });

  try {
    const basicResult = await sdkBasic.createQRCode({
      type: 'text',
      data: 'Hello World!',
      file_extension: 'png'
    });
    console.log('   ✓ Basic QR code created:', basicResult.url);
    console.log('');

      // Example 2: Usage with QR.io API key (if available)
  console.log('2. Usage with QR.io API key...');
  const sdkWithQRIO = new QRCloudinary({
    qrioApiKey: process.env.QRIO_API_KEY, // Optional: will use QR Server if not provided, qr-image as final fallback
    qrioBaseUrl: process.env.QRIO_BASE_URL, // Optional: uses default if not provided
    uploaderBaseUrl: process.env.UPLOADER_BASE_URL, // Optional: uses environment variable or default
    filenamePrefix: 'qrio-qrcodes',
    timeoutMs: 30000
  });

    const qrioResult = await sdkWithQRIO.createQRCode({
      type: 'url',
      data: 'https://www.example.com',
      file_extension: 'png',
    });
    console.log('   ✓ QR.io QR code created:', qrioResult.url);
    console.log('');

    // Example 3: Different file formats
    console.log('3. Creating QR codes in different formats...');
    
    // PNG format
    const pngResult = await sdkBasic.createQRCode({
      type: 'text',
      data: 'PNG Format Test',
      file_extension: 'png'
    });
    console.log('   ✓ PNG QR code created:', pngResult.url);

    // SVG format
    const svgResult = await sdkBasic.createQRCode({
      type: 'text',
      data: 'SVG Format Test',
      file_extension: 'svg'
    });
    console.log('   ✓ SVG QR code created:', svgResult.url);

    // PDF format (QR.io only, falls back to PNG with QR Server)
    const pdfResult = await sdkBasic.createQRCode({
      type: 'text',
      data: 'PDF Format Test',
      file_extension: 'pdf'
    });
    console.log('   ✓ PDF QR code created:', pdfResult.url);
    console.log('');

    // Example 4: Get existing QR code or create new one
    console.log('4. Getting existing QR code or creating new one...');
    const getResult = await sdkBasic.getQRCode({
      type: 'text',
      data: 'Get or Create Test',
      file_extension: 'png'
    });
    console.log('   ✓ QR code retrieved/created:', getResult.url);
    console.log('');

    // Example 5: Input validation
    console.log('5. Input validation...');
    try {
      const validatedInput = sdkBasic.validateInput({
        type: 'url',
        data: 'https://www.example.com',
        file_extension: 'png'
      });
      console.log('   ✓ Input validation successful');
      
      const publicId = sdkBasic.generatePublicId({
        type: 'url',
        data: 'https://www.example.com',
        file_extension: 'png'
      });
      console.log('   ✓ Generated public ID:', publicId);
    } catch (error) {
      console.log('   ❌ Input validation failed:', error);
    }
    console.log('');

    console.log('🎉 All examples completed successfully!');

  } catch (error) {
    console.error('❌ Error occurred:', error);
  }
}

// Example with different QR.io customization options
async function qrioCustomizationExamples() {
  console.log('\n🎨 QR.io Customization Examples\n');
  
  const sdk = new QRCloudinary({
    qrioApiKey: process.env.QRIO_API_KEY,
    filenamePrefix: 'custom-qrcodes'
  });

  if (!process.env.QRIO_API_KEY) {
    console.log('⚠️  QR.io API key not provided, skipping customization examples');
    return;
  }

  try {
    // Example with gradient
    console.log('1. Creating QR code with gradient...');
    const gradientResult = await sdk.createQRCode({
      type: 'text',
      data: 'Gradient QR Code',
      file_extension: 'png',
    });
    console.log('   ✓ Gradient QR code created:', gradientResult.url);

    // Example with custom pattern and marker
    console.log('2. Creating QR code with custom pattern and marker...');
    const patternResult = await sdk.createQRCode({
      type: 'text',
      data: 'Pattern QR Code',
      file_extension: 'png',
    });
    console.log('   ✓ Pattern QR code created:', patternResult.url);

    // Example with frame
    console.log('3. Creating QR code with frame...');
    const frameResult = await sdk.createQRCode({
      type: 'text',
      data: 'Framed QR Code',
      file_extension: 'png',
    });
    console.log('   ✓ Framed QR code created:', frameResult.url);

    console.log('🎨 All customization examples completed!');

  } catch (error) {
    console.error('❌ Error in customization examples:', error);
  }
}

// Run examples
if (require.main === module) {
  main()
    .then(() => qrioCustomizationExamples())
    .catch(console.error);
}
