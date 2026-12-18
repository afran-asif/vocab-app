"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export type DailyCompleteResult =
  | { ok: true; remaining: number; dayCompleted: boolean }
  | { ok: false };

// Called by the memorise flow when a Daily 10 word is finished.
// Marks the item done; when the last item of the day is done the whole set
// is completed (which lights up that day's cell in the green tracker).
export async function completeDailyItem(
  itemId: string,
): Promise<DailyCompleteResult> {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const item = await prisma.dailySetItem.findFirst({
    where: { id: itemId, set: { userId: session.user.id } },
    select: {
      id: true,
      setId: true,
      doneAt: true,
      set: { select: { completedAt: true } },
    },
  });
  if (!item) return { ok: false };

  const now = new Date();

  if (!item.doneAt) {
    await prisma.dailySetItem.updateMany({
      where: { id: item.id, doneAt: null },
      data: { doneAt: now },
    });
  }

  const remaining = await prisma.dailySetItem.count({
    where: { setId: item.setId, doneAt: null },
  });

  let dayCompleted = false;
  if (remaining === 0 && !item.set.completedAt) {
    const updated = await prisma.dailySet.updateMany({
      where: { id: item.setId, completedAt: null },
      data: { completedAt: now },
    });
    dayCompleted = updated.count > 0;
  }

  if (!item.doneAt || dayCompleted) {
    revalidatePath("/dashboard/daily");
    revalidatePath("/dashboard");
  }

  return { ok: true, remaining, dayCompleted };
}
