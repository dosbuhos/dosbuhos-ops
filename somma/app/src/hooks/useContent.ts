import { useGetContent } from "@workspace/api-client-react";

export function useContent() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, isLoading, error } = useGetContent({ query: { retry: 1 } as any });

  return {
    content: data,
    isLoading,
    error,
    lessons: data?.lessons ?? [],
    wines: data?.wines ?? [],
    dishes: data?.dishes ?? [],
    scripts: data?.scripts ?? [],
    quizzes: data?.quizzes ?? [],
    resources: data?.resources ?? [],
    brandStory: data?.brandStory ?? [],
    serviceTraining: data?.serviceTraining ?? [],
    serviceQuizzes: data?.serviceQuizzes ?? [],
  };
}
