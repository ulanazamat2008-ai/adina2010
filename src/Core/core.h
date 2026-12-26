// Mini Service Desk: өтінімдерді өңдеу алгоритмдері (C++).
// Функциялар C# кодынан P/Invoke арқылы шақырылады, сондықтан олар
// extern "C" түрінде жарияланған және тек қарапайым типтерді қолданады.
#pragma once
#include <cstdint>

#if defined(__EMSCRIPTEN__)
#include <emscripten/emscripten.h>
#define SD_API extern "C" EMSCRIPTEN_KEEPALIVE
#elif defined(_WIN32)
#define SD_API extern "C" __declspec(dllexport)
#else
#define SD_API extern "C"
#endif

enum Status {
    ST_NEW, ST_ASSIGNED, ST_IN_PROGRESS, ST_DONE, ST_REJECTED, ST_COUNT
};
enum Role { ROLE_REQUESTER, ROLE_DISPATCHER, ROLE_WORKER };

// Форма қателерінің белгілері, олар бір санға біріктіріледі
enum FieldError { ERR_TITLE = 1, ERR_CATEGORY = 2, ERR_DESCRIPTION = 4 };

enum ImageKind { IMG_NONE, IMG_JPEG, IMG_PNG, IMG_GIF, IMG_WEBP };

// Өтінім жазбасы: алгоритмдерге керек өрістер ғана
struct TicketRow {
    int32_t id;
    int32_t status;
    int32_t category;
    int32_t worker_id;    // 0 - орындаушы тағайындалмаған
    int32_t created_min;  // уақыт минутпен беріледі
    int32_t closed_min;   // 0 - өтінім әлі жабылмаған
    int32_t text_offset;  // іздеу мәтінінің ортақ буфердегі орны
};

// Есептің бір жолы: бір орындаушының көрсеткіштері
struct ReportRow {
    int32_t worker_id;
    int32_t counts[ST_COUNT];
    int32_t percent;      // -1 - жабылған өтінім жоқ
    int32_t avg_minutes;  // -1 - орындалған өтінім жоқ
};

SD_API int sd_text_length(const char* text);
SD_API int sd_validate_ticket(const char* title, int category,
                              int category_count, const char* description);
SD_API int sd_can_change(int role, int status, int has_worker, int new_status);
SD_API int sd_image_kind(const uint8_t* data, int size);
SD_API int sd_filter(const TicketRow* rows, int count, const char* texts,
                     const char* query, int status, int category,
                     int32_t* result);
SD_API void sd_count_statuses(const TicketRow* rows, int count,
                              int32_t* counts);
SD_API int sd_percent(int done, int rejected);
SD_API void sd_report(const TicketRow* rows, int count,
                      ReportRow* report, int workers);
