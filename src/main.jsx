import React, { Suspense, lazy } from "react";
import ReactDOM from "react-dom/client";
import { DialRoot } from "dialkit";
import "dialkit/styles.css";
import App from "./App";
import { findCaseStudy } from "./caseStudies";
import "./index.css";

const isDev = import.meta.env.DEV;
const study = findCaseStudy(window.location.pathname);
const Page = study ? lazy(study.load) : App;

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <Page />
    </Suspense>
    {isDev && !study && <DialRoot />}
  </React.StrictMode>
);
