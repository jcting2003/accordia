const NOTES_URL = "http://localhost:5000/api/notes";

export async function requestNotes(path = "", options = {}) {
  const response = await fetch(NOTES_URL + path, {
    ...options,
    credentials: "include",
  });

  if (response.status === 204) return null;

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Unable to complete the notebook request.");
  }
  return data;
}
