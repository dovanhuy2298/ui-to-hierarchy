import { notFound } from "next/navigation";

export default async function Page() {
  const post = await getPost();
  if (!post) {
    notFound();
  }
}
