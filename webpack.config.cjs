const fs = require('fs');
const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');

const envFile = path.resolve(__dirname, '.env');
if (fs.existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

for (const name of ['REACT_APP_SUPABASE_URL', 'REACT_APP_SUPABASE_KEY']) {
  if (!process.env[name]) {
    throw new Error(`環境変数 ${name} が設定されていません。.env またはデプロイ先の環境変数に設定してください。`);
  }
}

module.exports = (env, argv) => { // Use function form to access mode
  const isProduction = argv.mode === 'production';

  return {
    entry: {
      app: './src/app/index.jsx', // Changed entry point
    },
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: isProduction ? '[name].[contenthash].bundle.js' : '[name].bundle.js', // Add contenthash for production
      clean: true, // Clean dist folder before build
    },
  module: {
    // 開発時の値はwebpackの既定と同じ。関数を直接指定すると前回のモジュールグラフが再利用されなくなり、
    // 途中でビルドをやり直したときに html-webpack-plugin が
    // 「Child compilation has already started」で止まる問題を避けられる（webpack 5.114.4、html-webpack-plugin 5.6.8）
    unsafeCache: isProduction ? false : (module) => /[\\/]node_modules[\\/]/.test(module.nameForCondition() || ''),
    rules: [
      {
        test: /\.(js|jsx)$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: ['@babel/preset-env', '@babel/preset-react']
          }
        }
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader']
      }
    ]
  },
  resolve: {
    extensions: ['.js', '.jsx']
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: './src/app/public/index.html', // Changed template path
      filename: 'index.html',
      favicon: './src/app/public/favicon.svg',
      chunks: ['app'] // Changed chunk name
    }),
    // Removed mobile HtmlWebpackPlugin
    new webpack.DefinePlugin({
      'process.env.NODE_ENV': JSON.stringify(argv.mode), // Define NODE_ENV based on mode
      'process.env.REACT_APP_SUPABASE_URL': JSON.stringify(process.env.REACT_APP_SUPABASE_URL),
      'process.env.REACT_APP_SUPABASE_KEY': JSON.stringify(process.env.REACT_APP_SUPABASE_KEY)
    })
  ],
  devtool: isProduction ? 'source-map' : 'eval-source-map', // Add source maps
  devServer: {
    static: {
      directory: path.join(__dirname, 'dist'),
    },
    hot: true,
    port: 3002, // Keep dev server port
    historyApiFallback: true, // For single-page applications
  },
  optimization: {
    splitChunks: {
      chunks: 'all',
    }
  },
  performance: {
    hints: isProduction ? 'warning' : false // Show performance hints in production
  }
}};
