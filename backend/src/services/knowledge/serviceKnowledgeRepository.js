const servicesData = require('../../data/karnatakaServices.json')

const TOPIC_TO_SERVICE_ID = {
  income_certificate: 'income-certificate',
  caste_certificate: 'caste-certificate',
  residence_certificate: 'residence-certificate',
  ews_certificate: 'ews-certificate',
}

class ServiceKnowledgeRepository {
  constructor(services = servicesData) {
    this.services = Array.isArray(services) ? services : []
  }

  listServices() {
    return this.services.map((s) => ({
      id: s.id,
      serviceName: s.serviceName,
      localizedNames: s.localizedNames,
      category: s.category,
      description: s.description,
      officialWebsite: s.officialWebsite,
      alternatePortal: s.alternatePortal,
      verificationStatus: s.verificationStatus,
      lastVerificationDate: s.lastVerificationDate,
      unverifiedFields: s.unverifiedFields,
    }))
  }

  getServiceById(id) {
    if (!id || typeof id !== 'string') return null
    const target = id.trim().toLowerCase()
    return this.services.find((s) => s.id.toLowerCase() === target) || null
  }

  retrieveRelevantServices(query = '', { activeTopic = null, limit = 2 } = {}) {
    const normalizedQuery = String(query || '').toLowerCase().trim()
    const mappedTopicId = activeTopic ? TOPIC_TO_SERVICE_ID[activeTopic] : null

    const scored = this.services
      .map((service) => {
        let score = 0

        if (mappedTopicId && service.id === mappedTopicId) {
          score += 50
        }

        if (normalizedQuery) {
          if (normalizedQuery.includes(service.serviceName.toLowerCase())) {
            score += 80
          }
          for (const alias of service.aliases || []) {
            const aliasLower = alias.toLowerCase()
            if (normalizedQuery.includes(aliasLower)) {
              score += aliasLower.length >= 6 ? 45 : 20
            }
          }
        }

        return { service, score }
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((entry) => entry.service)

    return scored
  }

  formatForLLM(services = []) {
    if (!Array.isArray(services) || services.length === 0) return ''

    return services
      .map((s) => {
        return [
          `Service: ${s.serviceName} (${s.responsibleDepartment})`,
          `Official portals: ${s.officialWebsite}, ${s.alternatePortal}`,
          `Required documents: ${s.requiredDocuments.join('; ')}`,
          `Online steps: ${s.onlineProcedure.join(' -> ')}`,
          `Offline steps: ${s.offlineProcedure.join(' -> ')}`,
          `Fees (UNVERIFIED EXACT AMOUNT): ${s.applicableFees?.summary}`,
          `Processing time (UNVERIFIED EXACT DAYS): ${s.processingTime?.summary}`,
          `Verification: ${s.verificationStatus} (checked ${s.lastVerificationDate})`,
        ].join('\n')
      })
      .join('\n---\n')
  }

  toPublicMetadata(services = []) {
    return services.map((s) => ({
      id: s.id,
      serviceName: s.serviceName,
      officialWebsite: s.officialWebsite,
      alternatePortal: s.alternatePortal,
      sourceUrls: s.sourceUrls,
      verificationStatus: s.verificationStatus,
      lastVerificationDate: s.lastVerificationDate,
      unverifiedFields: s.unverifiedFields,
    }))
  }
}

module.exports = {
  ServiceKnowledgeRepository,
}
