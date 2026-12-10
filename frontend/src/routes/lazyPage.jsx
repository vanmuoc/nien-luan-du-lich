// src/routes/lazyPage.jsx
import { Suspense } from "react";
import PageSkeleton from "../components/common/PageSkeleton";

/**
 * Bọc một page lazy trong Suspense có skeleton giữ chỗ (FE-LZY-01/02).
 * @param {import('react').ComponentType<object>} Page
 * @param {object} [props]
 */
export const lazyPage = (Page, props) => (
  <Suspense fallback={<PageSkeleton rows={8} />}>
    <Page {...props} />
  </Suspense>
);

export default lazyPage;
