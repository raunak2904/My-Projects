
const DATABASE_NAME = "kizunaMedia";
const DATABASE_VERSION = 1;
const STORE_NAME = "mediaFiles";

// Open the IndexedDB database
function openMediaDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(
      DATABASE_NAME,
      DATABASE_VERSION
    );

    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, {
          keyPath: "id",
        });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(
        request.error ?? new Error("Unable to open media database.")
      );
    };
  });
}

// Save an image or video file
export async function saveMediaFile(
  id: string,
  file: File
): Promise<void> {
  const database = await openMediaDatabase();

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(
        STORE_NAME,
        "readwrite"
      );

      transaction.objectStore(STORE_NAME).put({
        id,
        file,
        name: file.name,
        type: file.type,
        size: file.size,
        savedAt: new Date().toISOString(),
      });

      transaction.oncomplete = () => resolve();

      transaction.onerror = () => {
        reject(
          transaction.error ?? new Error("Unable to save media.")
        );
      };

      transaction.onabort = () => {
        reject(
          transaction.error ?? new Error("Media saving was cancelled.")
        );
      };
    });
  } finally {
    database.close();
  }
}

// Retrieve a saved image or video file
export async function getMediaFile(
  id: string
): Promise<File | undefined> {
  const database = await openMediaDatabase();

  try {
    return await new Promise<File | undefined>((resolve, reject) => {
      const transaction = database.transaction(
        STORE_NAME,
        "readonly"
      );

      const request = transaction.objectStore(STORE_NAME).get(id);

      request.onsuccess = () => {
        resolve(request.result?.file as File | undefined);
      };

      request.onerror = () => {
        reject(
          request.error ?? new Error("Unable to retrieve media.")
        );
      };
    });
  } finally {
    database.close();
  }
}

// Delete a saved media file
export async function deleteMediaFile(
  id: string
): Promise<void> {
  const database = await openMediaDatabase();

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(
        STORE_NAME,
        "readwrite"
      );

      transaction.objectStore(STORE_NAME).delete(id);

      transaction.oncomplete = () => resolve();

      transaction.onerror = () => {
        reject(
          transaction.error ?? new Error("Unable to delete media.")
        );
      };

      transaction.onabort = () => {
        reject(
          transaction.error ?? new Error("Media deletion was cancelled.")
        );
      };
    });
  } finally {
    database.close();
  }
}

// Create a temporary URL for displaying saved media
export async function getMediaUrl(
  id: string
): Promise<string | null> {
  const file = await getMediaFile(id);

  if (!file) {
    return null;
  }

  return URL.createObjectURL(file);
}

