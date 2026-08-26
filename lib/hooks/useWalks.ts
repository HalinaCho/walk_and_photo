import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { Mood, Tone, Walk } from "@/lib/types";

const BUCKET = "walk-photos";
const SIGNED_URL_TTL = 60 * 60; // 1 hour

interface WalkRow {
  id: string;
  user_id: string;
  image_path: string;
  caption: string;
  tone: Tone;
  mood: Mood;
  tags: string[];
  lat: number | null;
  lng: number | null;
  region: string | null;
  taken_at: string;
  created_at: string;
}

async function toWalk(row: WalkRow): Promise<Walk> {
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(row.image_path, SIGNED_URL_TTL);
  return {
    id: row.id,
    userId: row.user_id,
    imagePath: row.image_path,
    imageUrl: data?.signedUrl ?? "",
    caption: row.caption,
    tone: row.tone,
    mood: row.mood,
    tags: row.tags,
    lat: row.lat,
    lng: row.lng,
    region: row.region,
    takenAt: row.taken_at,
    createdAt: row.created_at,
  };
}

export function useWalks(userId: string | undefined) {
  return useQuery({
    queryKey: ["walks", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("walks")
        .select("*")
        .order("taken_at", { ascending: false });
      if (error) throw error;
      return Promise.all((data as WalkRow[]).map(toWalk));
    },
    enabled: !!userId,
  });
}

export interface CreateWalkInput {
  userId: string;
  imageBlob: Blob;
  caption: string;
  tone: Tone;
  mood: Mood;
  tags: string[];
  lat: number | null;
  lng: number | null;
  region: string | null;
}

export function useCreateWalk() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateWalkInput) => {
      const imagePath = `${input.userId}/${crypto.randomUUID()}.webp`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(imagePath, input.imageBlob, { contentType: "image/webp" });
      if (uploadError) throw uploadError;

      const { error: insertError } = await supabase.from("walks").insert({
        user_id: input.userId,
        image_path: imagePath,
        caption: input.caption,
        tone: input.tone,
        mood: input.mood,
        tags: input.tags,
        lat: input.lat,
        lng: input.lng,
        region: input.region,
      });
      if (insertError) {
        await supabase.storage.from(BUCKET).remove([imagePath]);
        throw insertError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["walks"] });
    },
  });
}

export function useDeleteWalk() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, imagePath }: { id: string; imagePath: string }) => {
      const { error } = await supabase.from("walks").delete().eq("id", id);
      if (error) throw error;
      await supabase.storage.from(BUCKET).remove([imagePath]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["walks"] });
    },
  });
}
