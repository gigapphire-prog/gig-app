import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Upload, Loader2, CheckCircle, AlertCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

export default function AIBetScanner({ onBetsExtracted }) {
  const [isScanning, setIsScanning] = useState(false);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [extractedBets, setExtractedBets] = useState(null);
  const [error, setError] = useState(null);
  const [editingIndex, setEditingIndex] = useState(null);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    setIsScanning(true);
    setError(null);
    setExtractedBets(null);

    try {
      // Upload the image
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setUploadedImage(file_url);

      // Extract bet details using AI vision
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `You are a precise sports betting data extractor. Analyze this betting screenshot and extract EVERY SINGLE BET with EXACT accuracy.

CRITICAL INSTRUCTIONS:
1. Extract ALL bets visible - winning, losing, and pending. DO NOT skip any bet.
2. Read all text carefully - use EXACT values from the image, never estimate
3. For dates: Look for match dates or bet placement dates in the image. Common formats: "Jan 3", "03/01", "2026-01-03", or match time like "15:30". If you see a date/time, convert it to YYYY-MM-DD format. Current date for reference: 2026-01-03
4. For result detection, look for indicators like:
   - Green checkmark, "Won", "W", green color = WIN
   - Red X, "Lost", "L", red color, crossed out = LOSS
   - Orange/yellow, "Pending", clock icon = PENDING
   - "Void", "Push", refunded = PUSH

EXTRACTION RULES for EACH bet:
- sport: Exact sport (Football, Basketball, Tennis, Soccer, etc.)
- event: FULL team/player names (e.g., "Arsenal vs Chelsea", "Lakers vs Celtics")
- bet_type: Exact type (Moneyline, Spread, Over/Under, Asian Handicap, 1X2, etc.)
- odds: EXACT decimal odds as shown (1.85, 2.50, etc.) - must be a number
- stake: EXACT stake amount - must be a number
- currency: Currency code (HUF, EUR, USD, GBP) - default to HUF if unclear
- result: Determine from visual indicators:
  * "win" - if marked as won, green, checkmark
  * "loss" - if marked as lost, red, X, crossed out
  * "pending" - if ongoing, yellow/orange, clock icon
  * "push" - if voided or refunded
- profit_loss: EXACT P/L calculation:
  * Win: (odds × stake) - stake
  * Loss: -stake (negative number)
  * Pending/Push: 0
- date: Match/bet date in YYYY-MM-DD format. Parse from visible dates in image.
- risk_level: "low" (odds < 1.8), "medium" (1.8-2.5), "high" (>2.5)
- notes: Bet ID, league, platform name, special conditions if visible

VALIDATION:
- Extract ALL bets, not just winning ones
- Odds between 1.01 and 100.0
- Stake must be positive
- Result must match P/L: win=positive, loss=negative, pending/push=0
- Only extract what's clearly readable

Return array with ALL bets found, or empty array if none visible.`,
        file_urls: [file_url],
        response_json_schema: {
          type: "object",
          properties: {
            bets: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  sport: { type: "string" },
                  event: { type: "string" },
                  bet_type: { type: "string" },
                  odds: { type: "number" },
                  stake: { type: "number" },
                  currency: { type: "string", default: "USD" },
                  result: { type: "string", enum: ["win", "loss", "pending", "push"] },
                  profit_loss: { type: "number" },
                  date: { type: "string" },
                  risk_level: { type: "string", enum: ["low", "medium", "high"] },
                  notes: { type: "string" }
                }
              }
            }
          }
        }
      });

      if (!result.bets || result.bets.length === 0) {
        setError('No bets found in the image. Please ensure the screenshot shows bet details clearly.');
        toast.error('No bets detected');
      } else {
        setExtractedBets(result.bets);
        toast.success(`Found ${result.bets.length} bet${result.bets.length > 1 ? 's' : ''}!`);
      }
    } catch (err) {
      setError('Failed to analyze image. Please try again.');
      toast.error('Analysis failed');
      console.error(err);
    } finally {
      setIsScanning(false);
    }
  };

  const handleConfirmBets = async () => {
    if (!extractedBets || extractedBets.length === 0) return;

    try {
      // Add currency from localStorage if not present
      const currency = localStorage.getItem('app_currency') || 'USD';
      const betsToCreate = extractedBets.map(bet => ({
        ...bet,
        currency: bet.currency || currency
      }));

      // Create all bets
      await Promise.all(
        betsToCreate.map(bet => base44.entities.Bet.create(bet))
      );

      toast.success(`Successfully logged ${betsToCreate.length} bet${betsToCreate.length > 1 ? 's' : ''}!`);
      
      // Notify parent and reset
      if (onBetsExtracted) {
        onBetsExtracted(betsToCreate);
      }
      
      setUploadedImage(null);
      setExtractedBets(null);
      setError(null);
    } catch (err) {
      toast.error('Failed to log bets');
      console.error(err);
    }
  };

  const handleReset = () => {
    setUploadedImage(null);
    setExtractedBets(null);
    setError(null);
    setEditingIndex(null);
  };

  const handleEditBet = (index, field, value) => {
    const updated = [...extractedBets];
    updated[index] = { ...updated[index], [field]: value };
    setExtractedBets(updated);
  };

  const handleRemoveBet = (index) => {
    const updated = extractedBets.filter((_, i) => i !== index);
    setExtractedBets(updated);
    if (updated.length === 0) {
      handleReset();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-orange-500/10 to-red-600/5 border border-orange-500/30 rounded-2xl p-6 mb-6"
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-orange-500/20 rounded-xl">
          <Camera className="w-5 h-5 text-orange-400" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-white">AI Bet Scanner</h3>
          <p className="text-sm text-gray-400">Upload a screenshot to automatically log bets</p>
        </div>
      </div>

      {!uploadedImage && !isScanning && (
        <label className="flex flex-col items-center justify-center p-8 bg-white/5 border-2 border-dashed border-white/20 rounded-xl cursor-pointer hover:bg-white/10 hover:border-orange-500/40 transition-all group">
          <Upload className="w-10 h-10 text-gray-400 group-hover:text-orange-400 mb-3 transition-colors" />
          <p className="text-sm text-gray-400 mb-1">Click to upload a betting screenshot</p>
          <p className="text-xs text-gray-600">PNG, JPG, or JPEG (max 10MB)</p>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>
      )}

      {isScanning && (
        <div className="flex flex-col items-center justify-center py-8">
          <Loader2 className="w-10 h-10 text-orange-500 animate-spin mb-4" />
          <p className="text-sm text-gray-400">Analyzing your bets...</p>
        </div>
      )}

      <AnimatePresence>
        {uploadedImage && !isScanning && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            {/* Preview Image */}
            <div className="mb-4 relative">
              <img
                src={uploadedImage}
                alt="Uploaded bet screenshot"
                className="w-full rounded-lg border border-white/10"
              />
              <button
                onClick={handleReset}
                className="absolute top-2 right-2 p-2 bg-black/80 hover:bg-black rounded-lg transition-colors"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            {/* Error State */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-4"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-red-400 mb-1">Analysis Failed</p>
                    <p className="text-sm text-red-300">{error}</p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Extracted Bets */}
            {extractedBets && extractedBets.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="w-5 h-5 text-green-400" />
                    <p className="text-sm font-medium text-green-400">
                      Found {extractedBets.length} bet{extractedBets.length > 1 ? 's' : ''}
                    </p>
                  </div>
                  <p className="text-xs text-gray-400">Review the details below and confirm to log them</p>
                </div>

                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {extractedBets.map((bet, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="bg-white/5 border border-white/10 rounded-xl p-4 hover:border-orange-500/30 transition-all"
                    >
                      {editingIndex === idx ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-xs text-gray-400 mb-1 block">Sport</label>
                              <input
                                type="text"
                                value={bet.sport}
                                onChange={(e) => handleEditBet(idx, 'sport', e.target.value)}
                                className="w-full px-2 py-1 text-sm bg-white/5 border border-white/10 rounded text-white"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-400 mb-1 block">Bet Type</label>
                              <input
                                type="text"
                                value={bet.bet_type}
                                onChange={(e) => handleEditBet(idx, 'bet_type', e.target.value)}
                                className="w-full px-2 py-1 text-sm bg-white/5 border border-white/10 rounded text-white"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="text-xs text-gray-400 mb-1 block">Event</label>
                            <input
                              type="text"
                              value={bet.event}
                              onChange={(e) => handleEditBet(idx, 'event', e.target.value)}
                              className="w-full px-2 py-1 text-sm bg-white/5 border border-white/10 rounded text-white"
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="text-xs text-gray-400 mb-1 block">Odds</label>
                              <input
                                type="number"
                                step="0.01"
                                value={bet.odds}
                                onChange={(e) => handleEditBet(idx, 'odds', parseFloat(e.target.value))}
                                className="w-full px-2 py-1 text-sm bg-white/5 border border-white/10 rounded text-white"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-400 mb-1 block">Stake</label>
                              <input
                                type="number"
                                value={bet.stake}
                                onChange={(e) => handleEditBet(idx, 'stake', parseFloat(e.target.value))}
                                className="w-full px-2 py-1 text-sm bg-white/5 border border-white/10 rounded text-white"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-400 mb-1 block">P/L</label>
                              <input
                                type="number"
                                value={bet.profit_loss}
                                onChange={(e) => handleEditBet(idx, 'profit_loss', parseFloat(e.target.value))}
                                className="w-full px-2 py-1 text-sm bg-white/5 border border-white/10 rounded text-white"
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-xs text-gray-400 mb-1 block">Result</label>
                              <select
                                value={bet.result}
                                onChange={(e) => handleEditBet(idx, 'result', e.target.value)}
                                className="w-full px-2 py-1 text-sm bg-white/5 border border-white/10 rounded text-white"
                              >
                                <option value="pending">Pending</option>
                                <option value="win">Win</option>
                                <option value="loss">Loss</option>
                                <option value="push">Push</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-xs text-gray-400 mb-1 block">Date</label>
                              <input
                                type="date"
                                value={bet.date}
                                onChange={(e) => handleEditBet(idx, 'date', e.target.value)}
                                className="w-full px-2 py-1 text-sm bg-white/5 border border-white/10 rounded text-white"
                              />
                            </div>
                          </div>
                          <div className="flex gap-2 pt-2">
                            <Button
                              onClick={() => setEditingIndex(null)}
                              size="sm"
                              className="flex-1 bg-green-500 hover:bg-green-600"
                            >
                              Save
                            </Button>
                            <Button
                              onClick={() => handleRemoveBet(idx)}
                              size="sm"
                              variant="outline"
                              className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                            >
                              Remove
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1">
                              <h4 className="font-semibold text-white text-sm mb-1">{bet.event}</h4>
                              <p className="text-xs text-gray-400">{bet.sport} • {bet.bet_type}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`text-xs px-2 py-1 rounded ${
                                bet.result === 'win' ? 'bg-green-500/20 text-green-400' :
                                bet.result === 'loss' ? 'bg-red-500/20 text-red-400' :
                                bet.result === 'push' ? 'bg-gray-500/20 text-gray-400' :
                                'bg-blue-500/20 text-blue-400'
                              }`}>
                                {bet.result}
                              </span>
                              <button
                                onClick={() => setEditingIndex(idx)}
                                className="p-1 hover:bg-white/10 rounded transition-colors"
                              >
                                <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div>
                              <p className="text-gray-500">Odds</p>
                              <p className="text-white font-medium">{bet.odds}</p>
                            </div>
                            <div>
                              <p className="text-gray-500">Stake</p>
                              <p className="text-white font-medium">{bet.stake}</p>
                            </div>
                            <div>
                              <p className="text-gray-500">P/L</p>
                              <p className={`font-medium ${bet.profit_loss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                {bet.profit_loss >= 0 ? '+' : ''}{bet.profit_loss}
                              </p>
                            </div>
                          </div>
                          {bet.notes && (
                            <p className="text-xs text-gray-500 mt-2 italic">{bet.notes}</p>
                          )}
                        </>
                      )}
                    </motion.div>
                  ))}
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={handleReset}
                    variant="outline"
                    className="flex-1 border-white/10"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleConfirmBets}
                    className="flex-1 bg-orange-500 hover:bg-orange-600 text-white"
                  >
                    Confirm & Log {extractedBets.length} Bet{extractedBets.length > 1 ? 's' : ''}
                  </Button>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}