"use server";

import { revalidatePath } from "next/cache";
import { requireOnboardedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

// Delete a document the user owns, plus its stored file. RLS guarantees the row
// belongs to the caller; we mirror the delete in storage with the service role.
export async function deleteDocument(formData: FormData) {
  const user = await requireOnboardedUser();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  const { data: doc } = await supabase
    .from("documents")
    .select("id, storage_path, user_id")
    .eq("id", id)
    .maybeSingle();

  if (!doc || doc.user_id !== user.id) return;

  if (doc.storage_path) {
    const svc = createServiceClient();
    await svc.storage.from("documents").remove([doc.storage_path]);
  }
  await supabase.from("documents").delete().eq("id", id);

  revalidatePath("/documents");
}
