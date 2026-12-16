/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  transpilePackages: ["next-mdx-remote"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
