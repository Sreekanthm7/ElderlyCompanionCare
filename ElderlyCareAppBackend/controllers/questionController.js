const Question = require("../models/Question")

/**
 * @desc    Get 5 randomly selected questions (different each request)
 * @route   GET /api/questions/daily
 * @access  Public
 */
exports.getDailyQuestions = async (req, res) => {
  try {
    const allQuestions = await Question.find({ isActive: true })

    if (allQuestions.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No questions available",
      })
    }

    // Group questions by category
    const byCategory = {}
    for (const q of allQuestions) {
      if (!byCategory[q.category]) byCategory[q.category] = []
      byCategory[q.category].push(q)
    }

    // Pick one random question from each category (up to 5 categories),
    // then fill remaining slots randomly from the rest
    const categories = Object.keys(byCategory)
    const selected = []
    const usedIds = new Set()

    // Shuffle categories so we don't always pick from the same ones first
    for (let i = categories.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[categories[i], categories[j]] = [categories[j], categories[i]]
    }

    // Pick one from each category (up to 5)
    for (const cat of categories.slice(0, 5)) {
      const pool = byCategory[cat]
      const pick = pool[Math.floor(Math.random() * pool.length)]
      selected.push(pick)
      usedIds.add(pick._id.toString())
    }

    // If fewer than 5 categories, fill remaining slots from unused questions
    if (selected.length < 5) {
      const remaining = allQuestions.filter((q) => !usedIds.has(q._id.toString()))
      for (let i = remaining.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[remaining[i], remaining[j]] = [remaining[j], remaining[i]]
      }
      for (const q of remaining) {
        if (selected.length >= 5) break
        selected.push(q)
      }
    }

    // Shuffle the final 5 so category order isn't predictable
    for (let i = selected.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[selected[i], selected[j]] = [selected[j], selected[i]]
    }

    const today = new Date().toISOString().split("T")[0]

    res.status(200).json({
      success: true,
      count: selected.length,
      date: today,
      data: {
        questions: selected.map((q) => ({
          _id: q._id,
          questionText: q.questionText,
          category: q.category,
        })),
      },
    })
  } catch (error) {
    console.error("Error fetching daily questions:", error)
    res.status(500).json({
      success: false,
      message: "Server error while fetching questions",
      error: error.message,
    })
  }
}

/**
 * @desc    Get all questions
 * @route   GET /api/questions
 * @access  Private (caretaker/admin)
 */
exports.getAllQuestions = async (req, res) => {
  try {
    const questions = await Question.find({ isActive: true }).sort({
      category: 1,
    })

    res.status(200).json({
      success: true,
      count: questions.length,
      data: { questions },
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error while fetching questions",
      error: error.message,
    })
  }
}
