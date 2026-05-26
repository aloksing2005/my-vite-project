import type { Context, Config } from "@netlify/functions";

// Function to check if a number is prime
function isPrime(n: number): boolean {
  if (n <= 1) return false;
  if (n <= 3) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

export default async (req: Request, context: Context) => {
  // Set default response headers for CORS just in case
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Content-Type": "application/json"
  };

  // Handle preflight OPTIONS request
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers });
  }

  // Handle GET method
  if (req.method === "GET") {
    return new Response(
      JSON.stringify({
        operation_code: 1
      }),
      { status: 200, headers }
    );
  }

  // Handle POST method
  if (req.method === "POST") {
    try {
      const body = await req.json();
      
      const data: any[] = body.data || [];
      const file_b64: string | undefined = body.file_b64;

      if (!Array.isArray(data)) {
        return new Response(
          JSON.stringify({
            is_success: false,
            message: "Invalid input. 'data' must be an array of strings."
          }),
          { status: 400, headers }
        );
      }

      const numbers: string[] = [];
      const alphabets: string[] = [];
      const lowercaseAlphabets: string[] = [];

      for (const item of data) {
        const itemStr = String(item).trim();
        if (itemStr === "") continue;

        // Check if number
        if (/^\d+$/.test(itemStr)) {
          numbers.push(itemStr);
        }
        // Check if alphabet (must be single character as per challenge notes)
        else if (/^[a-zA-Z]$/.test(itemStr)) {
          alphabets.push(itemStr);
          if (itemStr === itemStr.toLowerCase()) {
            lowercaseAlphabets.push(itemStr);
          }
        }
      }

      // Find highest lowercase alphabet
      let highest_lowercase_alphabet: string[] = [];
      if (lowercaseAlphabets.length > 0) {
        let maxChar = lowercaseAlphabets[0];
        for (const char of lowercaseAlphabets) {
          if (char > maxChar) {
            maxChar = char;
          }
        }
        highest_lowercase_alphabet = [maxChar];
      }

      // Check if prime number is found in input
      let is_prime_found = false;
      for (const numStr of numbers) {
        const num = parseInt(numStr, 10);
        if (!isNaN(num) && isPrime(num)) {
          is_prime_found = true;
          break;
        }
      }

      // File handling
      let file_valid = false;
      let file_mime_type: string | undefined;
      let file_size_kb: string | undefined;

      if (file_b64 && file_b64.trim() !== "") {
        try {
          let buffer: Buffer;
          let detectedMime: string | null = null;

          // Check for Data URI prefix
          const dataUriMatch = file_b64.match(/^data:([^;]+);base64,(.+)$/);
          if (dataUriMatch) {
            detectedMime = dataUriMatch[1];
            buffer = Buffer.from(dataUriMatch[2], "base64");
          } else {
            buffer = Buffer.from(file_b64, "base64");
          }

          if (buffer.length > 0) {
            file_valid = true;
            file_size_kb = Math.round(buffer.length / 1024).toString();

            if (!detectedMime) {
              // Try to detect common mime types from magic bytes
              if (buffer.length >= 4) {
                const hex = buffer.toString("hex", 0, 4).toUpperCase();
                if (hex.startsWith("89504E47")) {
                  detectedMime = "image/png";
                } else if (hex.startsWith("FFD8FF")) {
                  detectedMime = "image/jpeg";
                } else if (hex.startsWith("25504446")) {
                  detectedMime = "application/pdf";
                } else {
                  detectedMime = "application/octet-stream";
                }
              } else {
                detectedMime = "application/octet-stream";
              }
            }
            file_mime_type = detectedMime;
          }
        } catch (e) {
          file_valid = false;
        }
      }

      // Candidate details requested by user
      const responseBody: any = {
        is_success: true,
        user_id: "alok_singh_10082005",
        email: "aloksingh231022@acropolis.in",
        roll_number: "0827CS231034",
        numbers,
        alphabets,
        highest_lowercase_alphabet,
        is_prime_found,
        file_valid
      };

      if (file_valid) {
        responseBody.file_mime_type = file_mime_type;
        responseBody.file_size_kb = file_size_kb;
      }

      return new Response(JSON.stringify(responseBody), { status: 200, headers });

    } catch (error: any) {
      return new Response(
        JSON.stringify({
          is_success: false,
          message: "Internal Server Error or Invalid JSON input",
          error: error.message
        }),
        { status: 500, headers }
      );
    }
  }

  // Fallback for unsupported methods
  return new Response(
    JSON.stringify({
      is_success: false,
      message: `Method ${req.method} not allowed`
    }),
    { status: 405, headers }
  );
};

export const config: Config = {
  path: "/bfhl"
};
