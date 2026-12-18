import { MarkdownContent } from "@/components/about/MarkdownContent";

interface Props {
  myStory: string;
  whyThisExists: string;
  immunotherapy: string;
  myAnswer: string;
}

export function MyStoryTab({
  myStory,
  whyThisExists,
  immunotherapy,
  myAnswer,
}: Props) {
  return (
    <div className="flex flex-col gap-10">
      <MarkdownContent content={whyThisExists} />
      <hr className="border-border-default" />
      <MarkdownContent content={myStory} />
      <hr className="border-border-default" />
      <MarkdownContent content={immunotherapy} />
      <hr className="border-border-default" />
      <MarkdownContent content={myAnswer} />
    </div>
  );
}
