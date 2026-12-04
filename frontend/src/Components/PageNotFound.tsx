import { Link } from "react-router-dom";

export default function PageNotFound() {
  return (
    <div>
      <h2>404 - PAGE NOT FOUND</h2>
      <Link to="/">Back to Home</Link>
    </div>
  );
}
