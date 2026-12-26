import { lazy, Suspense } from "react";

// Графики лежат отдельным файлом. Если он не загрузился, урок всё равно должен открыться
const Figure = lazy(() => import("../figs/index.jsx").catch(() => ({ default: NoFigure })));
const NoFigure = () => <p className="warn">График не загрузился. Проверь интернет и обнови страницу.</p>;

export const Fig = ({ name }) => (
  <Suspense fallback={<div className="fig fig-wait" />}>
    <Figure name={name} />
  </Suspense>
);
