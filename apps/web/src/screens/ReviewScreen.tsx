import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import Badge, { resultVariant } from "../components/Badge";
import { getInterview } from "../lib/api";

export default function ReviewScreen() {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, error } = useQuery({
    queryKey: ["interview", id],
    queryFn: () => getInterview(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return <p className="p-8 text-gray-600">Loading review...</p>;
  }

  if (error || !data) {
    return (
      <div className="p-8">
        <p className="text-red-600">
          {error instanceof Error ? error.message : "Interview not found."}
        </p>
        <Link to="/" className="mt-4 inline-block text-blue-600 hover:underline">
          Start new interview
        </Link>
      </div>
    );
  }

  const review = data.session?.review;

  if (!review) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900">Review Not Available</h1>
        <p className="mt-2 text-gray-600">
          No review has been generated for this interview yet. Complete the interview
          session first.
        </p>
        <div className="mt-4 flex gap-4">
          <Link
            to={`/interview/${id}`}
            className="text-blue-600 hover:underline"
          >
            Back to interview
          </Link>
          <Link to="/" className="text-blue-600 hover:underline">
            Start new interview
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Interview Review</h1>
          <p className="mt-1 text-gray-600">
            {data.interview.title} · {data.interview.company}
          </p>
        </div>
        <Badge variant={resultVariant(review.overallRecommendation)} size="lg">
          {review.overallRecommendation}
        </Badge>
      </div>

      <Section title="Category Results">
        <ul className="space-y-2">
          {review.categoryResults.map((cat) => (
            <li
              key={cat.name}
              className="flex items-center justify-between rounded border border-gray-200 px-3 py-2"
            >
              <span className="font-medium text-gray-800">{cat.name}</span>
              <Badge variant={resultVariant(cat.result)}>{cat.result}</Badge>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Strengths">
        <BulletList items={review.strengths} />
      </Section>

      <Section title="Weaknesses">
        <BulletList items={review.weaknesses} />
      </Section>

      <Section title="Knowledge Gaps">
        <BulletList items={review.knowledgeGaps} />
      </Section>

      <Section title="Interview Summary">
        {review.interviewSummary.split("\n\n").map((paragraph, i) => (
          <p key={i} className="mb-3 text-gray-700 last:mb-0">
            {paragraph}
          </p>
        ))}
      </Section>

      <Section title="Suggested Improvements">
        <BulletList items={review.suggestedImprovements} />
      </Section>

      <Section title="Suggested Study Plan (30-day)">
        <div className="space-y-4">
          {review.studyPlan.map((week) => (
            <div
              key={week.week}
              className="rounded border border-gray-200 bg-gray-50 p-4"
            >
              <h3 className="font-semibold text-gray-900">
                Week {week.week}: {week.focus}
              </h3>
              <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-gray-700">
                {week.tasks.map((task, i) => (
                  <li key={i}>{task}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <div className="mt-8 border-t border-gray-200 pt-6">
        <Link
          to="/"
          className="inline-flex rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Start New Interview
        </Link>
      </div>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-lg font-semibold text-gray-900">{title}</h2>
      {children}
    </section>
  );
}

function BulletList({ items }: { items: string[] }) {
  if (items.length === 0) {
    return <p className="text-sm text-gray-500">None listed.</p>;
  }
  return (
    <ul className="list-inside list-disc space-y-1 text-gray-700">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
