import mongoose from "mongoose";
import dns from "dns";

function configureDns() {
  if (process.env.NODE_ENV !== "production") {
    try {
      dns.setDefaultResultOrder?.("ipv4first");
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
    } catch {
      // Ignore in environments where setting DNS servers is restricted
    }
  }
}

// In development, override DNS servers to Google/Cloudflare to resolve Windows/WSL Node.js SRV lookup issues with Atlas.
// In production, retain the hosting platform's native DNS resolvers.
configureDns();

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

let cached = global.mongooseCache;

if (!cached) {
  cached = global.mongooseCache = { conn: null, promise: null };
}

export async function connectToDatabase(): Promise<typeof mongoose> {
  configureDns();
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      "MONGODB_URI is not defined in environment variables. Please check your .env.local file."
    );
  }

  if (cached!.conn) {
    return cached!.conn;
  }

  if (!cached!.promise) {
    const opts: mongoose.ConnectOptions = {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    };

    const doConnect = async () => {
      configureDns();
      try {
        return await mongoose.connect(uri, opts);
      } catch (firstErr) {
        configureDns();
        // Automatic single retry for initial connect
        console.warn(
          "[Database Connection]: Initial connect attempt failed, retrying once...",
          (firstErr as Error).message
        );
        return await mongoose.connect(uri, opts);
      }
    };

    cached!.promise = doConnect();
  }

  try {
    cached!.conn = await cached!.promise;
  } catch (e) {
    cached!.promise = null;
    throw e;
  }

  return cached!.conn;
}

let replicaSetSupported: boolean | null = null;

export async function supportsReplicaSet(): Promise<boolean> {
  if (replicaSetSupported !== null) return replicaSetSupported;
  try {
    await connectToDatabase();
    const admin = mongoose.connection.db?.admin();
    if (!admin) {
      replicaSetSupported = false;
      return false;
    }
    const status = await admin
      .command({ hello: 1 })
      .catch(() => admin.command({ isMaster: 1 }));
    replicaSetSupported = Boolean(status?.setName);
    return replicaSetSupported;
  } catch {
    replicaSetSupported = false;
    return false;
  }
}

export function resetReplicaSetCache(): void {
  replicaSetSupported = null;
}
